---
name: openlayers-recipes
description: Scenario-based OpenLayers code recipes distilled from 56 topic guides (site/summary) and 286 official examples (examples/). Provides UI-free, minimal runnable ESM snippets and architecture selection tables for Maps/Views/Projections, Raster/OGC Services, COG/GeoZarr, Vector/Cluster/WebGLVector, Vector Tiles, Flat/Canvas Styling, Interactions, Controls/Overlays/A11y, Layer Clipping, and Animation/Workers/Export.
---

# OpenLayers Scenario Recipes (`site/summary` + `examples/` Distilled)

> **Source**: 56 topic guides in `site/summary/` + 286 official examples in `examples/`  
> **Rule**: All snippets strip away demo HTML/toolbar boilerplate and follow modern `OpenLayers >= 10.x` ESM (`ol/*.js`) APIs. Pair with `openlayers-modern-dev` for deprecated API and behavior checks.

## Quick Scenario Router

Load the matching reference file for copy-pasteable minimal snippets, mechanism selection matrices, and official `examples/<id>.html` pointers:

| Development Scenario | Covered Topics & Tags | Reference File |
| :--- | :--- | :--- |
| **Maps, Views & Projections** (Map setup, `useGeographic`, `proj4`, reprojection, `Graticule`, `View` padding/sync, Permalink) | `simple`, `geographic`, `projection`, `reprojection`, `graticule`, `zoom`, `view` | [references/maps-views-projections.md](references/maps-views-projections.md) |
| **Raster Tiles & OGC Services** (OSM, `ImageTile`, Azure Maps, StadiaMaps, `TileWMS`/`ImageWMS`, WMTS, WFS, OGC API, ArcGIS, TileJSON, HiDPI) | `xyz`, `osm`, `azure`, `wms`, `wmts`, `wfs`, `ogc`, `arcgis`, `tilejson`, `retina` | [references/raster-tiles-ogc-services.md](references/raster-tiles-ogc-services.md) |
| **COG, GeoZarr & Raster Processing** (`GeoTIFF` + `WebGLTile`, `GeoZarr` n-D datacubes, Band Math, Contrast Stretch, DEM Contours, `ol/source/Raster`) | `cog`, `geotiff`, `zarr`, `geozarr`, `raster`, `dem`, `sentinel` | [references/cog-geozarr-raster-processing.md](references/cog-geozarr-raster-processing.md) |
| **Vector Formats, Clustering & WebGLVector** (GeoJSON, TopoJSON, KML, GPX, WKT/WKB, `Vector` vs `VectorImage`, `Cluster`, `WebGLVectorLayer`, Loading Strategies) | `vector`, `geojson`, `kml`, `cluster`, `webgl`, `loading` | [references/vector-formats-performance.md](references/vector-formats-performance.md) |
| **Vector Tiles & Mapbox Style** (MVT `VectorTileLayer`, `ol-mapbox-style`, custom/reprojected tile grids, `getFeaturesInExtent`) | `vector tiles`, `mapbox`, `mvt`, `grid` | [references/vector-tiles-mapbox.md](references/vector-tiles-mapbox.md) |
| **Styling, Flat Expressions & Canvas** (Classic `Style`, dynamic functions, Flat Style rules, `interpolate` vs `interpolate-hcl`, `Style.renderer`, `Heatmap`, `declutter`) | `style`, `icon`, `canvas`, `heatmap`, `declutter`, `label` | [references/styling-expressions-canvas.md](references/styling-expressions-canvas.md) |
| **Interactions, Draw, Edit & Analysis** (`Select`, `Draw`, `Modify`, `Snap`, `Translate`, `DragBox`, `DragAndDrop`, `forEachFeatureAtPixel`, Measure, Turf/JSTS) | `interaction`, `draw`, `edit`, `modify`, `snap`, `select`, `drag-and-drop`, `topology` | [references/interactions-draw-edit-select.md](references/interactions-draw-edit-select.md) |
| **Controls, Overlays & Accessibility** (`Overlay` Popups/Tooltips, `OverviewMap`, `ScaleLine`, `FullScreen`, `MousePosition`, `ZoomSlider`, A11y, Web Components) | `overlay`, `popup`, `control`, `accessibility`, `custom-element` | [references/controls-overlays-a11y.md](references/controls-overlays-a11y.md) |
| **Layer Stack, Blending & Clipping** (`zIndex`, `minResolution`/`maxResolution`, `opacity`, Layer Swipe `ctx.clip()`, Vector Clipping, Side-by-Side Sync) | `layer`, `clipping`, `swipe`, `z-index`, `side-by-side` | [references/layers-composition-clipping.md](references/layers-composition-clipping.md) |
| **Animation, Workers & Export** (`View#animate`, `postrender` flight/GIF animation, `OffscreenCanvas` Workers, PNG/PDF export, Geolocation) | `animation`, `worker`, `offscreencanvas`, `export`, `geolocation` | [references/animation-workers-export.md](references/animation-workers-export.md) |
