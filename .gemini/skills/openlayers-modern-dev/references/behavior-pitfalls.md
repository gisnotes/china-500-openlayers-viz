# Behavior Changes & Runtime Pitfalls (`v7.0.0` ~ `v10.11.0`)

## 1. Projections & `useGeographic()`

- **`ol/proj.transform()` throws on unknown projections (`>= 10.3.0`)**:
  - Previously, unrecognized source or destination codes silently fell back to an identity transform.
  - Now it throws an `Error`. Check registration with `get(code)` from `ol/proj.js` (returns `null` if unregistered, e.g., before `register(proj4)`).
- **`ZoomToExtent` in `useGeographic()` mode (`>= 9.0.0`)**:
  - `ZoomToExtent` now expects geographic `[minLon, minLat, maxLon, maxLat]` coordinates when `useGeographic()` is active (previously expected view projection coordinates).

## 2. WMTS & WMS Sources

- **WMTS `optionsFromCapabilities` extent & `wrapX` (`>= 10.11.0`)**:
  - Tile grid extent is derived **only** from an advertised `BoundingBox` (`tileGrid.getExtent()` returns `null` if none is advertised); tile requests are bounded by tile matrix sizes and `TileMatrixSetLimits` instead.
  - `wrapX` is now determined by whether the first tile matrix spans the full projection width (instead of `WGS84BoundingBox`). Regional layers on a world-spanning matrix set (e.g., `GoogleMapsCompatible`) now default to `wrapX: true` — explicitly override `wrapX: false` if you want a single world copy:

```js
new WMTS({
  ...optionsFromCapabilities(capabilities, {layer: 'my-layer'}),
  wrapX: false,
});
```

- **`createFromCapabilitiesMatrixSet` respects `TileMatrixSetLimits` (`>= 10.10.0`)**:
  - Passing `matrixLimits` restricts tile requests to `MinTileRow`/`MaxTileRow`/`MinTileCol`/`MaxTileCol`. Pass no `matrixLimits` (or `[]`) if you need the full matrix range.
- **Updating WMS parameters (`>= 7.1.0`)**:
  - Mutating the `params` object passed to `ImageWMS` / `TileWMS` has no effect. Always call `source.updateParams({ TIME: '...' })`.

## 3. Hit Detection Nuances (`>= 7.5.0`)

- **Text fill**: `fill: new Fill({ color: 'transparent' })` (or `'text-fill-color': 'transparent'`) **is** hit-detected; `fill: null` (or `'text-fill-color': 'none'`) is **not** hit-detected.
- **Zero-opacity icons**: `ol/style/Image` subclasses (`Icon`, `CircleStyle`, `RegularShape`) are hit-detected regardless of `opacity: 0`.
- **Dashed outlines**: `MultiLineString`, `Polygon`, `MultiPolygon`, and `Circle` outlines are hit-detected along their entire length even when dashed (`lineDash`).
- **`textAlign` with `placement: 'line'`**: `'start'` and `'end'` now respect text direction (LTR vs RTL) rather than mapping unconditionally to `'right'`/`'left'`.

## 4. Raster, Controls, Events & Collections

- **`ol/source/Raster` resolutions (`>= 7.2.0`)**:
  - `Raster` automatically adopts `resolutions` from the first input source that defines them to avoid resampling artefacts. Pass `resolutions: null` to force processing at the current view resolution.
- **`ol/control/MousePosition` (`>= 7.0.0`, `7.2.0`)**:
  - `wrapX` defaults to `true` (clamps longitude to `[-180, 180]`); pass `wrapX: false` for unwrapped longitudes.
  - Keeps displaying the last coordinate when the pointer leaves the viewport; pass `placeholder: '&#160;'` to clear it on mouseout.
- **One-time `once()` listeners (`>= 10.4.0`)**:
  - Returning `false` from a listener registered with `once()` now stops event propagation (matching `on()`).
- **`ol/Collection` (`>= 7.0.0`)**:
  - Calling `setAt(index, item)` or `insertAt(index, item)` beyond the current collection length now throws an error instead of creating sparse `undefined` slots.
- **`Immediate` Canvas renderer (`>= 8.0.0`)**:
  - `Immediate#drawFeature` and `Immediate#drawGeometry` no longer reset custom canvas context transforms; save/restore your own `ctx` state.
