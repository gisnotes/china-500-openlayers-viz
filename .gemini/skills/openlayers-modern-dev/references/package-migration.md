# Package, ESM & TypeScript Migration (`v7.0.0` ~ `v10.11.0`)

## 1. ESM Subpath Imports (`.js` Extension Required)

OpenLayers ships as native ES Modules (`"type": "module"`). Always import concrete module paths with the `.js` extension:

```js
import 'ol/ol.css';
import Map from 'ol/Map.js';
import View from 'ol/View.js';
import TileLayer from 'ol/layer/Tile.js';
import OSM from 'ol/source/OSM.js';
import {fromLonLat} from 'ol/proj.js';
```

- **Full-build script users (`>= 7.1.0`)**: CDN/full-build script URLs are versioned and discouraged for production; prefer npm `ol` with a bundler (Vite, Rollup, webpack, esbuild).
- **Internet Explorer (`>= 7.0.0`)**: IE11 is no longer supported. Modern ES2020+ browser APIs are assumed.
- **`Intl.Segmenter` (`>= 10.10.0`)**: `TextPath` rendering relies on `Intl.Segmenter` (built into all modern browsers; very old browsers like Firefox < 125 need a polyfill).

## 2. Native TypeScript Support (`>= 7.0.0`)

- Starting with `v7.0.0`, the `ol` package ships official TypeScript declarations (`.d.ts`) generated directly from JSDoc/TS source.
- **Do NOT install `@types/ol`** — remove `@types/ol` if migrating an older TypeScript project, as it conflicts with built-in types.

## 3. Ecosystem Package Compatibility

- **`ol-mapbox-style`**:
  - `ol/layer/MapboxVector` was **removed** from `ol` in `8.0.0` to eliminate a circular dependency.
  - Use `import {MapboxVectorLayer} from 'ol-mapbox-style';` instead.
  - For OpenLayers `>= 10.4.0`, `ol-mapbox-style >= 12.4.0` is required.

## 4. Quick Legacy Migration (`v5 / v6 -> v7+`)

If you encounter legacy OpenLayers `v5` or `v6` codebases:

1. **Remove `@types/ol`** and upgrade `ol` to `^10.x`.
2. **Replace `ol/PluggableMap`** (`removed in 7.0.0`) with `ol/Map.js`.
3. **Replace `map.forEachLayerAtPixel()`** (`removed in 7.0.0`) with `layer.getData(pixel)` for pixel inspection or `map.forEachFeatureAtPixel()` for vector features.
4. **Update `ol/style/Image` (`Icon` / `RegularShape`) `displacement`** (`7.0.0`): `displacement` is no longer multiplied by `scale`. If you relied on scaled displacement, multiply it manually.
5. **Update `ol/layer/Graticule` (`7.0.0`)**: Default `intervals` now align with integer minutes and seconds; pass explicit `intervals` if formatting in decimal degrees.
6. **Replace `Stamen` (`8.0.0`) and `BingMaps` (`10.10.0`)** with `StadiaMaps` and `ImageTile` (Azure Maps) respectively.
