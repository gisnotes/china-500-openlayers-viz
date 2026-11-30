# Deprecated & Removed APIs (`v7.0.0` ~ `v10.11.0`)

## 1. Sources & Layers

| Removed / Deprecated API | Version | Replacement / Action |
| :--- | :--- | :--- |
| `ol/source/BingMaps` | Deprecated `10.10.0` | Use `ol/source/ImageTile.js` with Azure Maps tile URL (`https://atlas.microsoft.com/map/tile?subscription-key=...&api-version=2.0&tilesetId=microsoft.base.road&zoom={z}&x={x}&y={y}&tileSize=256`). |
| `ol/layer/WebGLPoints` (`WebGLPointsLayer`) | Deprecated `10.4.0` | Use `ol/layer/WebGLVector.js` (`WebGLVectorLayer`). Supports points, lines, and polygons; wrap filtered styles in `style: [{ filter, style }]`. |
| `ol/source/VectorTile#getFeaturesInExtent()` | Moved `10.0.0` | Call `vectorTileLayer.getFeaturesInExtent(extent)` on `ol/layer/VectorTile.js`. |
| `opaque` option on all `Tile` sources | Removed `10.0.0` | Remove the `opaque` option (no longer needed by renderer). |
| `ol/source/Stamen` | Removed `8.0.0` | Use `ol/source/StadiaMaps.js` (e.g., `layer: 'stamen_watercolor'`, `'stamen_terrain_labels'`). |
| `ol/layer/MapboxVector` | Removed `8.0.0` | Use `{ MapboxVectorLayer } from 'ol-mapbox-style'` (`>= 12.4.0` for `ol >= 10.4`). |
| `ol/source/ImageStatic` `imageSize` option | Removed `8.0.0` | Remove `imageSize`; compute `imageExtent` directly if resizing was intended. |
| `DataTile` source `tilePixelRatio` option | Removed `7.0.0` | Remove `tilePixelRatio`. |
| Sources `imageSmoothing` option | Removed `7.0.0` | Remove `imageSmoothing` from sources. |

## 2. Map, Controls & Rendering

| Removed / Deprecated API | Version | Replacement / Action |
| :--- | :--- | :--- |
| `Map#flushDeclutterItems()` | Removed `9.0.0` | Remove calls; decluttered items now preserve layer render order automatically. |
| `ol/webgl/Buffer`, `PostProcessingPass`, `RenderTarget` | Removed from public API `8.0.0` | Do not depend on internal WebGL utility classes; use `WebGLTileLayer` / `WebGLVectorLayer` or standard Canvas hooks. |
| `Map#forEachLayerAtPixel()` | Removed `7.0.0` | Use `layer.getData(pixel)` or `map.forEachFeatureAtPixel()`. |
| `ol/PluggableMap` | Removed `7.0.0` | Extend `ol/Map.js` directly. |
| `ol/render/canvas.js` `labelCache` | Removed `7.0.0` | Removed without replacement. |
| `MousePosition` `undefinedHTML` option | Removed `7.0.0` | Use `placeholder` instead (note: `placeholder: false` is invalid; omit `placeholder` to keep last coordinate). |
| `Overlay` deprecated options | Removed `7.0.0` | Use modern `Overlay` options (`position`, `positioning`, `offset`, `stopEvent`, `insertFirst`). |

## 3. Styles & Geometries

| Removed / Deprecated API | Version | Replacement / Action |
| :--- | :--- | :--- |
| `['get', 'prop', 'typeHint']` in Flat styles | Removed `10.0.0` | Remove type hint: `['get', 'prop']` (extra args now access nested properties/array items). |
| `RegularShape` `radius1` / Flat `shape-radius1` | Removed `9.0.0` | Use `radius` (or `radius` + `radius2` for stars) / `'shape-radius'`. |
| `ol/style/Icon` `imgSize` / Flat `icon-img-size` | Removed `8.0.0` | Remove `imgSize` / `'icon-img-size'`. |
| `WebGLPointsLayer` `symbol: { symbolType, ... }` | Removed `8.0.0` | Use Flat Style properties (`'circle-radius'`, `'shape-points'`, `'icon-src'`, etc.). |

## 4. Utilities & Errors

| Removed / Deprecated API | Version | Replacement / Action |
| :--- | :--- | :--- |
| `ol/array.js` `stableSort()` | Deprecated `10.7.0` | Use native `Array.prototype.sort()` (guaranteed stable since ES2019). |
| `ol/format/Polyline.js` `decodeDeltas`, `encodeDeltas`, `decodeFloats`, `encodeFloats` | Deprecated `10.7.0` | Deprecated without replacement. |
| `ol/AssertionError` and error codes | Deprecated `7.1.0`, Removed `8.0.0` | Catch standard `Error` and inspect `.message`. |
