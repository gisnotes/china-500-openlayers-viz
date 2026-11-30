# Interactions, Draw, Edit & Analysis

> Distilled from `site/summary/openlayers-{interaction,draw,edit,select-tolerance,drag-and-drop,topology-analysis}-guide.md` and `examples/`.

## 1. Draw + Modify + Snap Workflow (`examples/draw-and-modify-features.js`)

```js
import Draw from 'ol/interaction/Draw.js';
import Modify from 'ol/interaction/Modify.js';
import Snap from 'ol/interaction/Snap.js';

const modify = new Modify({source: vectorSource});
const draw = new Draw({source: vectorSource, type: 'Polygon'}); // Point | LineString | Polygon | Circle
const snap = new Snap({source: vectorSource});

// Always add Snap AFTER Draw/Modify so snapping runs on top of cursor coordinates
map.addInteraction(modify);
map.addInteraction(draw);
map.addInteraction(snap);
```

- **Pitfalls**:
  - `draw.finishDrawing()` returns the drawn `Feature` or `null` (`>= 9.0.0`).
  - `snap.on('snap', (e) => ...)` always has a non-null `e.feature`; check `e.segment === null` to detect vertex snap vs segment snap (`>= 9.2.0`).

## 2. Select & Hit Detection (`Select` vs `forEachFeatureAtPixel`)

```js
import Select from 'ol/interaction/Select.js';
import {click, pointerMove} from 'ol/events/condition.js';

const select = new Select({
  condition: click,
  hitTolerance: 5, // CSS pixels tolerance for thin lines/small points
  layers: [vectorLayer],
});
map.addInteraction(select);

select.on('select', (e) => {
  console.log('Selected:', e.selected, 'Deselected:', e.deselected);
});
```

For lightweight hover tooltips without `Select` overhead, use `map.forEachFeatureAtPixel`:

```js
map.on('pointermove', (evt) => {
  if (evt.dragging) {
    return;
  }
  const feature = map.forEachFeatureAtPixel(evt.pixel, (f) => f, {hitTolerance: 5});
  map.getTargetElement().style.cursor = feature ? 'pointer' : '';
});
```

## 3. Drag-and-Drop File Import (`examples/drag-and-drop.js`)

```js
import DragAndDrop from 'ol/interaction/DragAndDrop.js';
import {GeoJSON, GPX, IGC, KML, TopoJSON} from 'ol/format.js';

const dragAndDrop = new DragAndDrop({
  formatConstructors: [GPX, GeoJSON, IGC, KML, TopoJSON],
});
dragAndDrop.on('addfeatures', (event) => {
  vectorSource.addFeatures(event.features);
  map.getView().fit(vectorSource.getExtent());
});
map.addInteraction(dragAndDrop);
```

## 4. Client-Side Topology & Measurement

- **Geodesic length & area (`ol/sphere.js`)**: Use `getLength(geom)` and `getArea(geom)` for accurate ellipsoidal measurements regardless of `EPSG:3857` distortion (`examples/measure.js`).
- **Topology (Buffer, Union, Intersect)**: Integrate `@turf/turf` (`examples/turf.html`) or `jsts` (`examples/jsts.html`) with `GeoJSON` format read/write.

## 5. Official Examples Index

`draw-and-modify-features`, `draw-features`, `draw-shapes`, `draw-freehand`, `snap`, `modify-features`, `select-features`, `select-hover-features`, `box-selection`, `translate-features`, `drag-and-drop`, `measure`, `measure-style`, `turf`, `jsts`.
