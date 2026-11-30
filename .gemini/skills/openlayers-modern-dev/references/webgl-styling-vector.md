# WebGL, Flat Styles & Vector Rules (`v7.0.0` ~ `v10.11.0`)

## 1. `WebGLVectorLayer` & Flat Style Evolution

- **Use `ol/layer/WebGLVector.js` instead of `WebGLPointsLayer` (`>= 10.4.0`)**:
  - `WebGLVectorLayer` renders points, lines, and polygons with the same flat style syntax.
  - **`variables` is a top-level layer option (`>= 10.3.0`)**, NOT inside `style`.
  - **`filter` is paired with `style` inside a rule array (`>= 10.4.0`)**:

```js
import WebGLVectorLayer from 'ol/layer/WebGLVector.js';

const layer = new WebGLVectorLayer({
  source: vectorSource,
  variables: {
    minYear: 1850,
    maxYear: 2015,
  },
  style: [
    {
      filter: ['between', ['get', 'year'], ['var', 'minYear'], ['var', 'maxYear']],
      style: {
        'circle-radius': 8,
        'circle-fill-color': 'blue',
      },
    },
  ],
});
```

- **No type hints in `'get'` expressions (`>= 10.0.0`)**:
  - Additional arguments to `['get', ...]` now traverse nested objects/arrays (e.g., `['get', 'properties', 'name']`).
  - Replace `['get', 'foo', 'number[]']` with `['get', 'foo']`.

- **WebGL unsupported flat-style features (`>= 8.0.0`)**:
  - Decluttering, dashed/line-join outlines, and `CanvasPattern` fill patterns are still Canvas-only.

## 2. Color Interpolation: `interpolate` vs `interpolate-hcl` (`>= 10.11.0`)

- Previously, `['interpolate', ...]` over colors interpolated in **HCL** on Canvas but in **sRGB** on WebGL.
- Starting in **`10.11.0`**, `['interpolate', ...]` mixes colors in **sRGB on both Canvas and WebGL**, and preserves fractional channel values.
- If you want the perceptual HCL gradient on the **Canvas** renderer, use `['interpolate-hcl', ...]`:

```js
// Unified sRGB across Canvas & WebGL (10.11+)
const srgbStyle = {
  'fill-color': ['interpolate', ['linear'], ['get', 'value'], 0, 'red', 1, 'green'],
};

// Perceptual HCL gradient (Canvas renderer only)
const hclStyle = {
  'fill-color': ['interpolate-hcl', ['linear'], ['get', 'value'], 0, 'red', 1, 'green'],
};
```

## 3. Decluttering & Render Order (`>= 9.0.0`)

- Decluttered items in `VectorLayer` and `VectorTileLayer` now **preserve the layer stack order** and intra-layer render order instead of being lifted above all layers.
- `Map#flushDeclutterItems()` has been removed. If you want labels/symbols above all other layers, place them in a dedicated top-most layer.

## 4. Vector, GeoJSON, Draw & Snap Behavior Changes

- **GeoJSON empty coordinate arrays (`>= 10.11.0`)**: GeoJSON geometries (except `GeometryCollection`) with empty `coordinates: []` now parse as `null` geometries per the GeoJSON spec, rather than geometries with empty coordinate arrays.
- **`GeometryCollection` constructor (`>= 9.0.0`)**: Must be passed an array of geometries (an empty array `[]` is valid; omitting the argument throws).
- **`Draw#finishDrawing()` (`>= 9.0.0`)**: Returns the drawn `Feature` or `null` if drawing cannot be finished (previously returned `undefined`).
- **`Snap` event (`>= 9.2.0`)**: `event.feature` is now **never `null`** (even on segment snaps). To distinguish vertex vs segment snap, check `event.segment`: `null` means vertex snap, non-null means segment snap.
- **`RegularShape` / `Circle` dashed stroke default (`>= 8.0.0`)**: Passing `lineDash` to `Stroke` inside `RegularShape` or `CircleStyle` now defaults `lineCap` to `'round'` instead of `'butt'`.
