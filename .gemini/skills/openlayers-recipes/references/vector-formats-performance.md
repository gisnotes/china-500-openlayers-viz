# Vector Formats, Clustering & WebGLVector

> Distilled from `site/summary/openlayers-{geojson,vector-formats,vector-performance,vector-vs-vectorimage,cluster,loading,webgl}-guide.md` and `examples/`.

## 1. Vector Rendering Architecture Choice

| Requirement | Layer Class | Why |
| :--- | :--- | :--- |
| Standard interactive vector (< 5k features) | `ol/layer/Vector.js` | Crisp per-frame rendering, full Canvas styling & decluttering. |
| Complex static/pan-heavy vector (5k–30k features) | `ol/layer/VectorImage.js` | Renders to an offscreen image during pan/zoom; crisp rotated text/symbols (`>= 10.11`). |
| Massive vector datasets (50k–500k+ points/lines/polygons) | `ol/layer/WebGLVector.js` | GPU-accelerated; replaces deprecated `WebGLPointsLayer` (`>= 10.4`). |

## 2. GeoJSON & Standard Formats + Loading Strategies

```js
import VectorLayer from 'ol/layer/Vector.js';
import VectorSource from 'ol/source/Vector.js';
import GeoJSON from 'ol/format/GeoJSON.js';
import {bbox as bboxStrategy} from 'ol/loadingstrategy.js';

const vectorLayer = new VectorLayer({
  source: new VectorSource({
    format: new GeoJSON(),
    url: (extent) => `https://api.example.com/features?bbox=${extent.join(',')}`,
    strategy: bboxStrategy,
  }),
});
```

- **Supported Formats** (`ol/format/*`): `GeoJSON`, `TopoJSON`, `KML`, `GPX`, `IGC`, `WKT`, `WKB`, `GML`, `MVT`.
- **Pitfall (`>= 10.11.0`)**: GeoJSON geometries with empty `coordinates: []` parse as `null` geometry.

## 3. Clustering (`ol/source/Cluster`)

```js
import Cluster from 'ol/source/Cluster.js';
import VectorSource from 'ol/source/Vector.js';
import VectorLayer from 'ol/layer/Vector.js';

const clusterSource = new Cluster({
  distance: 40,
  minDistance: 20,
  source: new VectorSource({url: 'data.geojson', format: new GeoJSON()}),
});

const clusterLayer = new VectorLayer({
  source: clusterSource,
  style: (feature) => {
    const size = feature.get('features').length;
    return {
      'circle-radius': size > 1 ? 14 : 7,
      'circle-fill-color': size > 1 ? '#3399CC' : '#ff6600',
      'text-value': size > 1 ? String(size) : '',
      'text-fill-color': '#fff',
    };
  },
});
```

- For dynamic hull preview & overlapping-point spiderfying, see `examples/clusters-dynamic.html` and `examples/earthquake-clusters.html`.

## 4. High-Performance `WebGLVectorLayer` (`>= 10.4.0`)

```js
import WebGLVectorLayer from 'ol/layer/WebGLVector.js';

const webglLayer = new WebGLVectorLayer({
  source: vectorSource,
  variables: {highlightedId: -1},
  style: [
    {
      filter: ['==', ['var', 'highlightedId'], ['id']],
      style: {'stroke-color': 'white', 'stroke-width': 3, 'fill-color': [255, 255, 255, 0.4]},
    },
    {
      else: true,
      style: {'stroke-color': '#3399CC', 'stroke-width': 1.5, 'fill-color': 'rgba(51,153,204,0.3)'},
    },
  ],
});

// Update variable without rebuilding geometry buffers
webglLayer.updateStyleVariables({highlightedId: hoveredId});
```

## 5. Official Examples Index

`geojson`, `topojson`, `kml`, `gpx`, `igc`, `wkt`, `wkb`, `cluster`, `clusters-dynamic`, `earthquake-clusters`, `vector-esri`, `loadingstrategy`, `webgl-vector-layer`, `webgl-vector-tiles`, `image-vector-layer`.
