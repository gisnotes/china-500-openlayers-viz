# Animation, Workers & Export

> Distilled from `site/summary/openlayers-{animation,trajectory-flight-animation,worker-offscreencanvas,export-pdf-scale,geolocation-orientation}-guide.md` and `examples/`.

## 1. View Animations (`View#animate()`, `examples/animation.js`)

```js
view.animate(
  {center: targetCoords, duration: 1000},
  {zoom: 12, duration: 500},
  (complete) => {
    if (complete) {
      console.log('Animation finished');
    }
  },
);
```

## 2. Smooth Feature / Trajectory Animation (`postrender`, `examples/feature-move-animation.js`)

Drive frame-by-frame motion with `tileLayer.on('postrender', animate)` + `map.render()` instead of `setInterval`:

```js
function animate(event) {
  const frameState = event.frameState;
  const elapsed = frameState.time - startTime;
  const progress = Math.min(elapsed / duration, 1);
  movingFeature.getGeometry().setCoordinates(lineGeom.getCoordinateAt(progress));
  if (progress < 1) {
    map.render(); // Schedule next frame
  }
}
```

## 3. OffscreenCanvas & Web Workers (`examples/offscreen-canvas.js`)

Move heavy vector/tile rendering off the main thread by transferring `<canvas>.transferControlToOffscreen()` to a Web Worker that runs `ol/render/canvas/Immediate.js` or `VectorTileLayer` logic, while forwarding map `frameState` / view changes via `postMessage`.

## 4. Export Map to PNG / PDF (`examples/export-map.js`, `examples/export-pdf.js`)

Wait for `map.once('rendercomplete', ...)` and composite all `.ol-layer canvas` elements onto an export canvas (respecting `layerCanvas.style.opacity` and `transform` matrix):

```js
map.once('rendercomplete', () => {
  const exportCanvas = document.createElement('canvas');
  const size = map.getSize();
  exportCanvas.width = size[0];
  exportCanvas.height = size[1];
  const ctx = exportCanvas.getContext('2d');

  document.querySelectorAll('.ol-layer canvas').forEach((canvas) => {
    if (canvas.width > 0) {
      const opacity = canvas.parentNode.style.opacity || canvas.style.opacity;
      ctx.globalAlpha = opacity === '' ? 1 : Number(opacity);
      const transform = canvas.style.transform;
      const matrix = transform.match(/^matrix\(([^\(]*)\)$/)?.[1].split(',').map(Number);
      if (matrix) {
        ctx.setTransform(...matrix);
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx.drawImage(canvas, 0, 0);
    }
  });
  const dataUrl = exportCanvas.toDataURL('image/png');
});
map.renderSync();
```

- **CORS Requirement**: Every tile/image source must set `crossOrigin: 'anonymous'` or `exportCanvas.toDataURL()` will throw a `SecurityError`.

## 5. Geolocation (`ol/Geolocation`, `examples/geolocation.js`)

```js
import Geolocation from 'ol/Geolocation.js';

const geolocation = new Geolocation({
  trackingOptions: {enableHighAccuracy: true},
  projection: view.getProjection(),
});
geolocation.setTracking(true);
geolocation.on('change:position', () => {
  const coords = geolocation.getPosition();
  if (coords) {
    view.setCenter(coords);
  }
});
```

## 6. Official Examples Index

`animation`, `flight-animation`, `feature-move-animation`, `animated-gif`, `offscreen-canvas`, `worker`, `export-map`, `export-pdf`, `print-to-scale`, `geolocation`, `geolocation-orientation`, `device-orientation`.
