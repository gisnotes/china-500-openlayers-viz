# Maps, Views & Projections

> Distilled from `site/summary/openlayers-{geographic,projection,reprojection,graticule-projections-tissot,view-positioning-padding,view-sync-permalink-moveend,zoom}-guide.md` and `examples/`.

## 1. Minimal Map Setup (Default EPSG:3857 vs `useGeographic()`)

```js
import 'ol/ol.css';
import Map from 'ol/Map.js';
import View from 'ol/View.js';
import TileLayer from 'ol/layer/Tile.js';
import OSM from 'ol/source/OSM.js';
import {fromLonLat} from 'ol/proj.js';

const map = new Map({
  target: 'map',
  layers: [new TileLayer({source: new OSM()})],
  view: new View({
    center: fromLonLat([116.4, 39.9]), // EPSG:3857 meters
    zoom: 10,
  }),
});
```

If your app works purely in `[lon, lat]` (`EPSG:4326`) coordinates, call `useGeographic()` once at startup (`examples/geographic.html`):

```js
import {useGeographic} from 'ol/proj.js';

useGeographic(); // View center, extents, and geometry coordinates use [lon, lat]
const view = new View({center: [116.4, 39.9], zoom: 10});
```

- **Pitfall**: When `useGeographic()` is enabled, `ZoomToExtent` also expects geographic `[minLon, minLat, maxLon, maxLat]` (`>= 9.0.0`).

## 2. Custom Projections with `proj4`

Register custom EPSG codes before calling `transform()` or creating a `View` (`examples/reprojection.html`, `examples/proj4js.html`):

```js
import proj4 from 'proj4';
import {register} from 'ol/proj/proj4.js';
import {get as getProjection, transform} from 'ol/proj.js';

proj4.defs('EPSG:27700', '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +units=m +no_defs');
register(proj4);

const proj27700 = getProjection('EPSG:27700');
proj27700.setExtent([0, 0, 700000, 1300000]); // Recommended for tile grids & bounds

// Always verify registration before transform() (ol >= 10.3 throws on unknown codes)
if (getProjection('EPSG:27700')) {
  const coords = transform([-0.1276, 51.5072], 'EPSG:4326', 'EPSG:27700');
}
```

- **Raster Reprojection**: OpenLayers automatically reprojects `Tile` and `Image` layers when `source.getProjection()` differs from `view.getProjection()` (`examples/reprojection.html`, `examples/reprojection-image.html`). Ensure `setExtent()` is set on custom `proj4` projections for accurate tile grid generation.

## 3. View Positioning, Padding & Fitting

When sidebars/toolbars overlap the map canvas, use `view.padding` (`[top, right, bottom, left]` in CSS pixels) so `fit()`, `centerOn()`, and `getCenter()` account for the unobstructed area (`examples/view-padding.html`):

```js
view.padding = [60, 320, 40, 20];
view.fit(vectorSource.getExtent(), {
  padding: [20, 20, 20, 20],
  duration: 500,
  maxZoom: 16,
});
```

- **Zoom constraints**: Use `minZoom`, `maxZoom`, `extent`, `constrainOnlyCenter: true`, or `smoothExtentConstraint: false` on `View` (`examples/center.html`, `examples/zoom-constrained.html`).

## 4. Graticule & View Synchronization

```js
import Graticule from 'ol/layer/Graticule.js';
import Stroke from 'ol/style/Stroke.js';

const graticule = new Graticule({
  strokeStyle: new Stroke({color: 'rgba(255,120,0,0.7)', width: 1, lineDash: [4, 4]}),
  showLabels: true,
  wrapX: true,
});
```

- **Multi-map sync**: Share the **same `View` instance** between two `Map` instances (`new Map({ view })`) for instant zero-lag synchronization (`examples/side-by-side.html`).
- **URL Permalink**: Use `ol/interaction/Link.js` (`new Link()`) to automatically sync `center`, `zoom`, `rotation`, and layers with URL query/hash parameters (`examples/permalink.html`).

## 5. Official Examples Index

`simple`, `geographic`, `reprojection`, `reprojection-wgs84`, `reprojection-image`, `view-padding`, `center`, `zoom-constrained`, `min-zoom`, `graticule`, `tissot`, `side-by-side`, `permalink`, `moveend`.
