# Styling, Flat Expressions & Canvas

> Distilled from `site/summary/openlayers-{style,labels-declutter,canvas-clipping,svg-canvas-transform-color}-guide.md` and `examples/`.

## 1. Styling Mechanism Selection

| Mechanism | Best For | Key API |
| :--- | :--- | :--- |
| **Flat Style Expressions** | Rule-based, data-driven, Canvas + WebGL portable styles | `{ 'fill-color': ['match', ...], 'circle-radius': ['get', 'r'] }` |
| **Classic OOP Style** | Static symbols, `Icon`, `RegularShape`, `Text` | `new Style({ fill, stroke, image, text })` |
| **Dynamic Style Function** | Complex JS logic or caching per feature/resolution | `(feature, resolution) => Style \| Style[]` |
| **Custom `Style.renderer`** | Custom Canvas effects & clipping inside geometries | `new Style({ renderer: (coords, state) => { ... } })` |
| **`Heatmap` Layer** | Point density / weighted kernel heatmap on WebGL | `new Heatmap({ source, blur, radius, weight })` |

## 2. Flat Style Expressions (`examples/style-expressions.js`)

```js
const layer = new VectorLayer({
  source: vectorSource,
  declutter: true,
  style: [
    {
      filter: ['>', ['get', 'pop_max'], 10_000_000],
      style: {
        'circle-radius': 8,
        'circle-fill-color': '#e63946',
        'text-value': ['concat', ['get', 'name'], ' (', ['to-string', ['get', 'pop_max']], ')'],
        'text-font': 'bold 14px sans-serif',
        'text-offset-y': -12,
        'text-fill-color': '#111',
        'text-stroke-color': '#fff',
        'text-stroke-width': 3,
      },
    },
    {
      else: true,
      style: {
        'circle-radius': 4,
        'circle-fill-color': '#457b9d',
      },
    },
  ],
});
```

- **Color Interpolation (`>= 10.11.0`)**: `['interpolate', ...]` mixes in sRGB on both Canvas & WebGL; use `['interpolate-hcl', ...]` for Canvas perceptual HCL gradients.
- **Hit detection with transparent text fill (`>= 7.5.0`)**: Use `'text-fill-color': 'transparent'` to remain clickable; use `'none'` (or `fill: null`) to skip hit detection.

## 3. Classic OOP Style (`Icon`, `RegularShape` & Caching)

```js
import Style from 'ol/style/Style.js';
import Icon from 'ol/style/Icon.js';
import Fill from 'ol/style/Fill.js';
import Stroke from 'ol/style/Stroke.js';

// Cache styles outside styleFunction to avoid GC pressure!
const iconStyle = new Style({
  image: new Icon({
    src: 'marker.png',
    anchor: [0.5, 1],
    color: '#ff3300', // Tints white/grayscale icons
    scale: 0.8,
  }),
});
```

- **Pitfall (`>= 9.0.0`)**: `RegularShape` uses `radius` (and `radius2` for stars); `radius1` and `'shape-radius1'` were removed.

## 4. `Heatmap` Layer (`examples/heatmap-earthquakes.js`)

```js
import Heatmap from 'ol/layer/Heatmap.js';

const heatmap = new Heatmap({
  source: vectorSource,
  blur: 15,
  radius: 8,
  weight: (feature) => parseFloat(feature.get('magnitude')) / 10,
});
```

## 5. Official Examples Index

`style-expressions`, `icon`, `icon-color`, `icon-repeat`, `regularshape`, `line-styles`, `polygon-styles`, `canvas-gradient-pattern`, `style-renderer`, `heatmap-earthquakes`, `vector-label-decluttering`, `rich-text-labels`, `street-labels`.
