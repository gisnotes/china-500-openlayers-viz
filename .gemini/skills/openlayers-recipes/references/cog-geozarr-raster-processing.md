# COG, GeoZarr & Raster Processing

> Distilled from `site/summary/openlayers-{cog,raster,elevation-contours-dem,sentinel-hub,temporal-dimensions}-guide.md` and `examples/`.

## 1. Cloud Optimized GeoTIFF (COG) with `WebGLTile`

Use `ol/source/GeoTIFF.js` + `ol/layer/WebGLTile.js` for client-side band math, NDVI, and contrast stretching (`examples/cog.js`, `examples/cog-style.js`):

```js
import Map from 'ol/Map.js';
import WebGLTileLayer from 'ol/layer/WebGLTile.js';
import GeoTIFF from 'ol/source/GeoTIFF.js';

const source = new GeoTIFF({
  sources: [{url: 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/.../B04.tif', min: 0, max: 3000}],
  normalize: false, // Keep raw values for shader band math
});

const normalize = (band) => ['/', band, 3000];
const red = normalize(['band', 1]);
const nir = normalize(['band', 2]);

const layer = new WebGLTileLayer({
  source,
  style: {
    gamma: 1.1,
    color: [
      'interpolate',
      ['linear'],
      ['/', ['-', nir, red], ['+', nir, red]], // NDVI
      -0.2, [191, 191, 191],
      0.2, [145, 191, 82],
      0.6, [0, 128, 0],
    ],
  },
});

// Auto-configure view from GeoTIFF projection & extent
const map = new Map({target: 'map', layers: [layer], view: source.getView()});
```

- **Dynamic Contrast Stretch**: Pass `variables: { redMax: 0.3, ... }` inside `WebGLTileLayer` `style` and call `layer.updateStyleVariables({ redMax: 0.5 })` for real-time updates (`examples/cog-stretch.js`, `examples/webgl-tile-style.js`).

## 2. GeoZarr (n-D Datacubes)

`ol/source/GeoZarr.js` streams multi-dimensional Zarr stores with `WebGLTileLayer` (`examples/geozarr-stretch.js`, `examples/geozarr-sparse.js`):

```js
import WebGLTileLayer from 'ol/layer/WebGLTile.js';
import GeoZarr from 'ol/source/GeoZarr.js';

const source = new GeoZarr({
  url: 'https://.../measurements/reflectance',
  bands: ['b04', 'b03', 'b02'], // Mapped to ['band', 1], ['band', 2], ['band', 3]
});

const layer = new WebGLTileLayer({
  source,
  style: {
    gamma: 1.5,
    color: ['array', ['/', ['band', 1], 0.3], ['/', ['band', 2], 0.3], ['/', ['band', 3], 0.3], 1],
  },
});
```

## 3. CPU Pixel Processing (`ol/source/Raster`)

For custom per-pixel JavaScript algorithms (shaded relief, dynamic elevation color ramps, sea-level rise) on Canvas (`examples/raster.js`, `examples/shaded-relief.js`):

```js
import ImageLayer from 'ol/layer/Image.js';
import RasterSource from 'ol/source/Raster.js';

const raster = new RasterSource({
  sources: [demSource],
  operationType: 'pixel', // or 'image' for neighborhood/convolution kernels
  operation: (pixels, data) => {
    const pixel = pixels[0]; // [R, G, B, A]
    // Modify pixel or return new [r, g, b, a]
    return pixel;
  },
});

raster.on('beforeoperations', (event) => {
  event.data.threshold = currentThreshold; // Pass UI state into worker thread
});

const layer = new ImageLayer({source: raster});
```

- **Pitfall (`>= 7.2.0`)**: `RasterSource` inherits `resolutions` from its first input source that defines them; set `resolutions: null` if you want processing at the current view resolution instead.

## 4. Official Examples Index

`cog`, `cog-style`, `cog-stretch`, `cog-math`, `cog-overviews`, `geozarr`, `geozarr-stretch`, `geozarr-sparse`, `raster`, `shaded-relief`, `sea-level`, `color-manipulation`, `image-filter`, `sentinel-hub`.
