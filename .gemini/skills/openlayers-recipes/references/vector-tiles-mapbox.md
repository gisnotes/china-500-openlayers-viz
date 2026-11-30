# Vector Tiles & Mapbox Style

> Distilled from `site/summary/openlayers-{mapbox-vector-tiles,vector-tiles-grid-reprojected}-guide.md` and `examples/`.

## 1. MVT (`VectorTileLayer` + `FlatStyle`)

```js
import VectorTileLayer from 'ol/layer/VectorTile.js';
import VectorTileSource from 'ol/source/VectorTile.js';
import MVT from 'ol/format/MVT.js';

const vtLayer = new VectorTileLayer({
  declutter: true,
  source: new VectorTileSource({
    format: new MVT(),
    url: 'https://api.maptiler.com/tiles/v3/{z}/{x}/{y}.pbf?key=YOUR_KEY',
    maxZoom: 14,
  }),
  style: [
    {
      filter: ['==', ['get', 'layer'], 'water'],
      style: {'fill-color': '#9db9e8'},
    },
    {
      else: true,
      filter: ['all', ['==', ['get', 'layer'], 'building'], ['<', ['resolution'], 10]],
      style: {'fill-color': '#6666', 'stroke-color': '#4446', 'stroke-width': 1},
    },
  ],
});
```

- **Querying features in extent (`>= 10.0.0`)**: Call `vtLayer.getFeaturesInExtent(extent)` on the **layer**, not on `vtSource`.

## 2. Mapbox Style JSON (`ol-mapbox-style >= 12.4.0`)

`ol/layer/MapboxVector` was removed in `8.0.0`. Use `ol-mapbox-style` directly (`examples/mapbox-vector-tiles.js`, `examples/mapbox-style.js`):

```js
import {MapboxVectorLayer} from 'ol-mapbox-style';
// or apply(map, styleUrl) for multi-layer Mapbox styles

const mbLayer = new MapboxVectorLayer({
  styleUrl: 'https://api.maptiler.com/maps/bright-v2/style.json?key=YOUR_KEY',
});
```

## 3. Feature Selection & Highlighting on Vector Tiles

Because MVT features are clipped to tiles and share IDs across tile boundaries, highlight by storing `selection[feature.getId()] = true` and calling `vtLayer.changed()` (`examples/vector-tile-selection.js`), or inspect tile features with `map.getFeaturesAtPixel(pixel)`.

## 4. Official Examples Index

`osm-vector-tiles`, `mapbox-vector-tiles`, `mapbox-style`, `vector-tile-info`, `vector-tile-selection`, `vector-tiles-4326`, `webgl-vector-tiles`, `mapbox-vector-tiles-advanced`.
