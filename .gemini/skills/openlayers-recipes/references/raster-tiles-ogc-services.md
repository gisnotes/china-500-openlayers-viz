# Raster Tiles & OGC Services

> Distilled from `site/summary/openlayers-{modern-tiles,cloud-providers,wms,wmts,ogc-api,ogc-getfeatureinfo-wfs,arcgis,tilejson,retina-hidpi}-guide.md` and `examples/`.

## 1. Source Selection Matrix

| Service / Provider | Recommended `ol/source` | Key Notes |
| :--- | :--- | :--- |
| **XYZ / OSM / MapTiler** | `OSM` / `ImageTile` (or `XYZ`) | Prefer `ImageTile` for modern URL templates & `tileSize: 512` HiDPI (`examples/xyz-retina.html`). |
| **Azure Maps** (Bing replacement) | `ImageTile` | `BingMaps` is deprecated (`>= 10.10.0`). Use Azure Maps `tilesetId` + `subscription-key` (`examples/azure-maps.html`). |
| **Stadia Maps** (Stamen replacement) | `StadiaMaps` | `Stamen` was removed (`>= 8.0.0`). Use `layer: 'stamen_watercolor'` etc. (`examples/stadia-maps.html`). |
| **WMS (Tiled / Single Image)** | `TileWMS` / `ImageWMS` | Use `ImageWMS` for labels that must not clip at tile borders; update params via `source.updateParams()`. |
| **WMTS** | `WMTS` + `optionsFromCapabilities` | `wrapX` defaults from matrix width (`>= 10.11.0`); override `wrapX: false` for regional grids. |
| **WFS / OGC API Features** | `VectorSource` + `GeoJSON` / `WFS` | Use `bbox` loading strategy (`ol/loadingstrategy.js`) for large datasets. |
| **ArcGIS REST** | `TileArcGISRest` / `ImageArcGISRest` | Supports `LAYERS`, `TIME`, and dynamic layer params (`examples/arcgis-tiled.html`). |

## 2. Modern `ImageTile` (XYZ, Azure Maps & HiDPI)

```js
import TileLayer from 'ol/layer/Tile.js';
import ImageTile from 'ol/source/ImageTile.js';

// High-DPI (512px) XYZ / MapTiler
const hiresLayer = new TileLayer({
  source: new ImageTile({
    url: 'https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=YOUR_KEY',
    tileSize: 512,
    crossOrigin: 'anonymous',
  }),
});

// Azure Maps (replaces deprecated BingMaps)
const azureLayer = new TileLayer({
  source: new ImageTile({
    url: 'https://atlas.microsoft.com/map/tile?subscription-key=YOUR_KEY&api-version=2.0&tilesetId=microsoft.base.road&zoom={z}&x={x}&y={y}&tileSize=256',
    attributions: `© ${new Date().getFullYear()} TomTom, Microsoft`,
  }),
});
```

## 3. WMS & `GetFeatureInfo`

```js
import TileLayer from 'ol/layer/Tile.js';
import TileWMS from 'ol/source/TileWMS.js';

const wmsSource = new TileWMS({
  url: 'https://ahocevar.com/geoserver/wms',
  params: {LAYERS: 'topp:states', TILED: true},
  serverType: 'geoserver',
  transition: 0,
});
const wmsLayer = new TileLayer({source: wmsSource});

// Update parameters dynamically (NEVER mutate params directly)
wmsSource.updateParams({CQL_FILTER: "STATE_NAME = 'California'"});

// GetFeatureInfo on map click
map.on('singleclick', async (evt) => {
  const url = wmsSource.getFeatureInfoUrl(
    evt.coordinate,
    map.getView().getResolution(),
    'EPSG:3857',
    {INFO_FORMAT: 'application/json'},
  );
  if (url) {
    const res = await fetch(url);
    const data = await res.json();
    console.log(data.features);
  }
});
```

## 4. WMTS from Capabilities

```js
import WMTSCapabilities from 'ol/format/WMTSCapabilities.js';
import TileLayer from 'ol/layer/Tile.js';
import WMTS, {optionsFromCapabilities} from 'ol/source/WMTS.js';

const parser = new WMTSCapabilities();
const text = await (await fetch('https://.../wmts?request=GetCapabilities')).text();
const result = parser.read(text);
const options = optionsFromCapabilities(result, {
  layer: 'my-layer',
  matrixSet: 'EPSG:3857',
});

const wmtsLayer = new TileLayer({
  source: new WMTS({
    ...options,
    wrapX: false, // Explicitly set false for regional layers on global matrix sets (ol >= 10.11)
  }),
});
```

## 5. Official Examples Index

`xyz`, `xyz-retina`, `xyz-esri`, `azure-maps`, `stadia-maps`, `wms-tiled`, `wms-image`, `wms-getfeatureinfo-tile`, `wms-getfeatureinfo-image`, `wmts-capabilities`, `wmts-hidpi`, `getfeatureinfo-layers`, `ogc-api-features`, `ogc-api-tiles`, `arcgis-tiled`, `arcgis-image`, `tilejson`.
