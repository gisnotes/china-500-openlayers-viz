# Layer Stack, Blending & Clipping

> Distilled from `site/summary/openlayers-{layer-stack-zindex-resolution,layer-swipe-clipping,canvas-clipping,side-by-side-sync}-guide.md` and `examples/`.

## 1. Layer Stack, Visibility & Resolution Gating

```js
const detailLayer = new VectorLayer({
  source: detailSource,
  zIndex: 10, // Higher zIndex renders on top
  minResolution: 0.5, // Visible when resolution >= 0.5
  maxResolution: 50,  // Visible when resolution < 50
  opacity: 0.85,
});
```

- **Note (`>= 9.0.0`)**: Decluttered labels/symbols stay within their layer's `zIndex` instead of floating above all layers. Put labels in a higher-`zIndex` layer if you want them on top.

## 2. Layer Swipe (`prerender` + `postrender` Canvas Clipping, `examples/layer-swipe.js`)

```js
let swipeRatio = 0.5; // 0..1

topLayer.on('prerender', (event) => {
  const ctx = event.context;
  const width = ctx.canvas.width * swipeRatio;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, ctx.canvas.height);
  ctx.clip();
});

topLayer.on('postrender', (event) => {
  event.context.restore();
});
```

## 3. Polygon / Vector Mask Clipping (`examples/layer-clipping-vector.js`)

To clip a raster or tile layer to a GeoJSON polygon boundary:

```js
import {getVectorContext} from 'ol/render.js';
import Style from 'ol/style/Style.js';
import Fill from 'ol/style/Fill.js';

const clipStyle = new Style({fill: new Fill({color: 'black'})});

targetLayer.on('postrender', (event) => {
  const ctx = event.context;
  const vectorContext = getVectorContext(event);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  vectorContext.setStyle(clipStyle);
  maskSource.forEachFeature((feature) => {
    vectorContext.drawGeometry(feature.getGeometry());
  });
  ctx.restore();
});
```

## 4. Official Examples Index

`layer-z-index`, `min-max-resolution`, `layer-opacity`, `layer-swipe`, `layer-clipping`, `layer-clipping-vector`, `side-by-side`, `blend-modes`.
