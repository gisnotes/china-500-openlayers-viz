---
name: openlayers-modern-dev
description: Modern OpenLayers (>= 7.0.0, synced to 10.11.0) development guidelines, ESM subpath import rules, deprecated/removed API replacements, flat style & WebGLVector rules, and behavior change pitfalls. Use whenever writing, reviewing, or migrating `ol` code to avoid outdated patterns.
---

# OpenLayers Modern Development Skill

> **Synced Baseline**: OpenLayers `10.11.0` (covering `v7.0.0` ~ `v10.11.0` upgrade notes & changelogs, plus a quick `v5/v6 -> v7+` legacy migration note).

## 1. Core Red Lines (Always Enforce)

1. **Always use `ol/<module>.js` ESM subpath imports** — Never use the legacy global `ol.*` namespace or `ol/PluggableMap` (removed in `7.0.0`; extend `ol/Map.js` instead). Import `ol/ol.css` for default map/control styling.
2. **Never use `ol/layer/WebGLPoints` (`>= 10.4.0` deprecated)** — Use `ol/layer/WebGLVector.js` instead. Note that `WebGLVectorLayer` expects `style` as an array of rule objects `[{ filter, style }]` when filtering, and `variables` is a top-level layer option (`>= 10.3.0`), not inside `style`.
3. **Never use the legacy `symbol: { symbolType: ... }` WebGL style format (`>= 8.0.0` removed)** — Use the Flat Style format (`'circle-radius'`, `'shape-points'`, `'icon-src'`, etc.) and do NOT pass type hints to `'get'` expressions like `['get', 'foo', 'number[]']` (`>= 10.0.0` removed).
4. **Never use `ol/source/Stamen` (`>= 8.0.0` removed) or `ol/source/BingMaps` (`>= 10.10.0` deprecated)** — Use `ol/source/StadiaMaps.js` (e.g. `layer: 'stamen_watercolor'`) for Stamen tiles, and `ol/source/ImageTile.js` with the Azure Maps tile API instead of BingMaps.
5. **Never use `ol/layer/MapboxVector` (`>= 8.0.0` removed)** — Import `{ MapboxVectorLayer }` from `ol-mapbox-style` (`>= 12.4.0` required for `ol >= 10.4.0`).
6. **Never mutate WMS `params` in place (`>= 7.1.0`)** — Always call `source.updateParams({ ... })` on `ImageWMS` / `TileWMS` to trigger parameter updates.
7. **Never call `Map#flushDeclutterItems()` (`>= 9.0.0` removed) or `VectorTileSource#getFeaturesInExtent()` (`>= 10.0.0` moved)** — Decluttered items now preserve layer render order automatically; call `vectorTileLayer.getFeaturesInExtent(extent)` on the layer instead of the source.
8. **Check projection registration before `transform()` (`>= 10.3.0`)** — `ol/proj.transform()` now throws on unknown projections instead of returning an identity transform; verify with `ol/proj.get(code)` first.

## 2. Quick Anti-Pattern Checklist

| Outdated / Broken Pattern | Modern Replacement (`ol >= 10.x`) | Since |
| :--- | :--- | :--- |
| `new WebGLPointsLayer({ style: { variables, filter, ... } })` | `new WebGLVectorLayer({ variables, style: [{ filter, style: { ... } }] })` | `10.3` / `10.4` |
| `new BingMaps({ key, imagerySet })` | `new ImageTile({ url: 'https://atlas.microsoft.com/map/tile?...' })` | `10.10.0` |
| `new Stamen({ layer: 'watercolor' })` | `new StadiaMaps({ layer: 'stamen_watercolor' })` | `8.0.0` |
| `import MapboxVectorLayer from 'ol/layer/MapboxVector'` | `import { MapboxVectorLayer } from 'ol-mapbox-style'` | `8.0.0` |
| `vtSource.getFeaturesInExtent(extent)` | `vtLayer.getFeaturesInExtent(extent)` | `10.0.0` |
| `['get', 'prop', 'number[]']` | `['get', 'prop']` (nested access: `['get', 'a', 'b']`) | `10.0.0` |
| `['interpolate', ...]` expecting Canvas HCL gradient | `['interpolate-hcl', ...]` (Canvas only; `interpolate` is sRGB everywhere) | `10.11.0` |
| `new RegularShape({ radius1: 10, ... })` / `'shape-radius1'` | `radius` (or `radius` + `radius2` for stars) / `'shape-radius'` | `9.0.0` |
| `new XYZ({ opaque: true })` | Remove `opaque` option | `10.0.0` |
| `new Icon({ imgSize: ... })` / `new ImageStatic({ imageSize: ... })` | Remove `imgSize` / `imageSize` | `8.0.0` |
| `map.forEachLayerAtPixel(...)` | `layer.getData(pixel)` or `map.forEachFeatureAtPixel(...)` | `7.0.0` |
| `stableSort(arr, fn)` / `ol/AssertionError` | Native `arr.sort(fn)` / standard `Error` | `10.7` / `8.0` |

## 3. Detailed References

Load the matching reference file when you need full migration tables, code diffs, or subtle behavior rules:

| Topic | Reference File |
| :--- | :--- |
| ESM `.js` imports, TypeScript native types, `ol-mapbox-style` & `v5/v6 -> v7+` legacy migration | [references/package-migration.md](references/package-migration.md) |
| Full `v7.0.0`–`v10.11.0` deprecated & removed API replacement table | [references/deprecated-apis.md](references/deprecated-apis.md) |
| Flat styles, `WebGLVector`, `interpolate` vs `interpolate-hcl`, GeoJSON & Vector/Draw/Snap changes | [references/webgl-styling-vector.md](references/webgl-styling-vector.md) |
| Hit detection, `Raster` resolutions, `WMTS`/`MousePosition`/`useGeographic` & browser behavior pitfalls | [references/behavior-pitfalls.md](references/behavior-pitfalls.md) |
