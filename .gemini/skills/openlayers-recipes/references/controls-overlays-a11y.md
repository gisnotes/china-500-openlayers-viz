# Controls, Overlays & Accessibility

> Distilled from `site/summary/openlayers-{overlay-popup,overviewmap-navigation-controls,fullscreen-portal-migration,attributions,web-components-a11y}-guide.md` and `examples/`.

## 1. Popup `Overlay` (`examples/popup.js`)

```js
import Overlay from 'ol/Overlay.js';

const popup = new Overlay({
  element: document.getElementById('popup'),
  autoPan: {animation: {duration: 250}},
});
map.addOverlay(popup);

map.on('singleclick', (evt) => {
  const feature = map.forEachFeatureAtPixel(evt.pixel, (f) => f);
  if (feature) {
    popup.setPosition(evt.coordinate);
  } else {
    popup.setPosition(undefined); // Hide overlay
  }
});
```

## 2. Standard Controls (`defaults`, `ScaleLine`, `OverviewMap`, `FullScreen`, `MousePosition`)

```js
import {defaults as defaultControls, FullScreen, MousePosition, OverviewMap, ScaleLine} from 'ol/control.js';
import {createStringXY} from 'ol/coordinate.js';

const map = new Map({
  controls: defaultControls({attributionOptions: {collapsible: true}}).extend([
    new ScaleLine({units: 'metric'}),
    new FullScreen({source: 'map-wrapper'}), // Include sidebars/overlays in fullscreen
    new OverviewMap({layers: [new TileLayer({source: new OSM()})], collapsed: false}),
    new MousePosition({
      coordinateFormat: createStringXY(4),
      projection: 'EPSG:4326',
      wrapX: true, // Default true in ol >= 7.2
      placeholder: '&#160;', // Clear text when pointer leaves viewport
    }),
  ]),
  // ...
});
```

## 3. Accessibility (A11y) & Web Components

- **Keyboard focus (`examples/accessible.html`)**: Set `tabindex="0"` on the `#map` `<div>` and optionally add a `<a class="skiplink" href="#map">Go to map</a>`. Built-in `KeyboardPan` and `KeyboardZoom` activate automatically when `#map` is focused.
- **Shadow DOM / Custom Elements (`examples/es2015-custom-element.js`)**: Import `ol/ol.css` inside the ShadowRoot (or adopt stylesheet) so controls and overlays render properly inside Web Components.

## 4. Official Examples Index

`popup`, `overlay`, `tooltip-on-hover`, `scale-line`, `overviewmap`, `overviewmap-custom`, `full-screen`, `full-screen-source`, `mouse-position`, `zoomslider`, `attributions`, `navigation-controls`, `accessible`, `es2015-custom-element`, `es2015-custom-element-a11y`.
