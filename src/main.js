import 'ol/ol.css';
import './style.css';

import Map from 'ol/Map.js';
import View from 'ol/View.js';
import Overlay from 'ol/Overlay.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import WebGLVectorLayer from 'ol/layer/WebGLVector.js';
import HeatmapLayer from 'ol/layer/Heatmap.js';
import XYZ from 'ol/source/XYZ.js';
import VectorSource from 'ol/source/Vector.js';
import Cluster from 'ol/source/Cluster.js';
import GeoJSON from 'ol/format/GeoJSON.js';
import TopoJSON from 'ol/format/TopoJSON.js';
import { useGeographic } from 'ol/proj.js';
import { defaults as defaultControls, FullScreen, MousePosition, ScaleLine } from 'ol/control.js';
import { createStringXY } from 'ol/coordinate.js';
import Style from 'ol/style/Style.js';
import CircleStyle from 'ol/style/Circle.js';
import Fill from 'ol/style/Fill.js';
import Stroke from 'ol/style/Stroke.js';
import Text from 'ol/style/Text.js';

// Use [lon, lat] (EPSG:4326) across View, GeoJSON & Overlays
useGeographic();

const formatGeoJSON = new GeoJSON();
let allFeatures = [];
let minRank = 1;
let maxRank = 500;
let selectedProvince = 'all';
let searchKeyword = '';
let currentMode = 'cluster';

const TDT_KEY = import.meta.env.VITE_TDT_KEY || '';

function createTdtLayer(layerType, visible = false) {
  return new TileLayer({
    visible,
    source: new XYZ({
      url: `https://t{0-7}.tianditu.gov.cn/DataServer?T=${layerType}&x={x}&y={y}&l={z}&tk=${TDT_KEY}`,
      maxZoom: 18,
      attributions: '© 天地图',
    }),
  });
}

// Basemap Layers: Tianditu Vector + Label, Tianditu Imagery + Label
const tdtVecLayer = createTdtLayer('vec_w', true);
const tdtCvaLayer = createTdtLayer('cva_w', true);
const tdtImgLayer = createTdtLayer('img_w', false);
const tdtCiaLayer = createTdtLayer('cia_w', false);

// Filtered raw vector source (shared by Cluster, WebGLVector, and Heatmap)
const rawSource = new VectorSource();

// Province Boundary Layer (TopoJSON)
const provinceSource = new VectorSource({
  url: `${import.meta.env.BASE_URL}data/china-provinces.topojson`,
  format: new TopoJSON(),
});

const provinceLayer = new VectorLayer({
  source: provinceSource,
  style: (feature) => {
    const provName = feature.get('name') || '';
    const isSelected = selectedProvince !== 'all' && provName.startsWith(selectedProvince);
    if (isSelected) {
      return new Style({
        stroke: new Stroke({ color: '#2563eb', width: 2.5 }),
        fill: new Fill({ color: 'rgba(37, 99, 235, 0.08)' }),
      });
    }
    return new Style({
      stroke: new Stroke({ color: 'rgba(30, 58, 138, 0.25)', width: 1 }),
    });
  },
});

// 1. Cluster Layer (Default)
const clusterSource = new Cluster({
  distance: 42,
  minDistance: 18,
  source: rawSource,
});

const clusterStyleCache = {};
const clusterLayer = new VectorLayer({
  source: clusterSource,
  style: (feature) => {
    const members = feature.get('features');
    const size = members.length;
    if (size === 1) {
      const rank = members[0].get('rank');
      const color = rank <= 50 ? '#ef4444' : rank <= 200 ? '#f97316' : '#3b82f6';
      const radius = rank <= 50 ? 9 : rank <= 200 ? 7 : 5.5;
      return new Style({
        image: new CircleStyle({
          radius,
          fill: new Fill({ color }),
          stroke: new Stroke({ color: '#ffffff', width: 1.5 }),
        }),
      });
    }
    const bucket = size > 100 ? 'xl' : size > 25 ? 'lg' : size > 8 ? 'md' : 'sm';
    const key = `${bucket}-${size}`;
    if (!clusterStyleCache[key]) {
      const color =
        size > 100 ? 'rgba(220, 38, 38, 0.88)' :
        size > 25 ? 'rgba(234, 88, 12, 0.88)' :
        size > 8 ? 'rgba(37, 99, 235, 0.88)' :
        'rgba(14, 165, 233, 0.88)';
      const radius = Math.min(26, 11 + Math.sqrt(size) * 1.8);
      clusterStyleCache[key] = new Style({
        image: new CircleStyle({
          radius,
          fill: new Fill({ color }),
          stroke: new Stroke({ color: '#ffffff', width: 2 }),
        }),
        text: new Text({
          text: String(size),
          fill: new Fill({ color: '#ffffff' }),
          font: 'bold 12px sans-serif',
        }),
      });
    }
    return clusterStyleCache[key];
  },
});

// 2. WebGLVectorLayer (Modern ol >= 10.4.0: top-level variables + rule array flat style)
const webglLayer = new WebGLVectorLayer({
  source: rawSource,
  visible: false,
  variables: {
    highlightedRank: -1,
    minRank: 1,
    maxRank: 500,
  },
  style: [
    {
      filter: ['==', ['var', 'highlightedRank'], ['get', 'rank']],
      style: {
        'circle-radius': 13,
        'circle-fill-color': '#facc15',
        'circle-stroke-color': '#0f172a',
        'circle-stroke-width': 2.5,
      },
    },
    {
      filter: ['between', ['get', 'rank'], ['var', 'minRank'], ['var', 'maxRank']],
      style: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['get', 'rank'],
          1, 11,
          50, 8,
          200, 6,
          500, 4.5,
        ],
        'circle-fill-color': [
          'interpolate',
          ['linear'],
          ['get', 'rank'],
          1, '#ef4444',
          50, '#f97316',
          200, '#3b82f6',
          500, '#06b6d4',
        ],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1.2,
      },
    },
  ],
});

// 3. Heatmap Layer weighted by log revenue
const heatmapLayer = new HeatmapLayer({
  source: rawSource,
  visible: false,
  blur: 20,
  radius: 14,
  weight: (feature) => {
    const rev = feature.get('revenue') || 4793562;
    return Math.min(1, Math.max(0.15, (Math.log10(rev) - 6.6) / 2.1));
  },
});

// Popup Overlay
const popupEl = document.getElementById('popup');
const popupContent = document.getElementById('popup-content');
const popupCloser = document.getElementById('popup-closer');

const popup = new Overlay({
  element: popupEl,
  autoPan: { animation: { duration: 250 } },
});

popupCloser.addEventListener('click', () => {
  popup.setPosition(undefined);
});

// Map Instance
const map = new Map({
  target: 'map',
  layers: [
    tdtVecLayer,
    tdtCvaLayer,
    tdtImgLayer,
    tdtCiaLayer,
    provinceLayer,
    clusterLayer,
    webglLayer,
    heatmapLayer,
  ],
  overlays: [popup],
  controls: defaultControls({ attributionOptions: { collapsible: true } }).extend([
    new ScaleLine({ units: 'metric' }),
    new FullScreen({ source: 'app-shell' }),
    new MousePosition({
      coordinateFormat: createStringXY(4),
      projection: 'EPSG:4326',
      wrapX: true,
      placeholder: '&#160;',
    }),
  ]),
  view: new View({
    center: [104.5, 35.8],
    zoom: 4.5,
    minZoom: 3,
    maxZoom: 18,
  }),
});

function formatRevenue(wanYuan) {
  const yi = wanYuan / 10000;
  return yi >= 10000
    ? `${(yi / 10000).toFixed(2)} 万亿元`
    : `${yi.toFixed(1)} 亿元`;
}

function showCompanyPopup(feature, coord) {
  const rank = feature.get('rank');
  const name = feature.get('name');
  const revenue = feature.get('revenue');
  const city = feature.get('city');
  const source = feature.get('geocodeSource');

  popupContent.innerHTML = `
    <div class="popup-title">#${rank} ${name}</div>
    <div class="popup-grid">
      <span>营业收入</span><strong>${formatRevenue(revenue)}</strong>
      <span>总部城市</span><strong>${city}</strong>
      <span>坐标来源</span><strong>${source}</strong>
    </div>
  `;
  popup.setPosition(coord || feature.getGeometry().getCoordinates());
}

// Click Interaction
map.on('singleclick', (evt) => {
  const hit = map.forEachFeatureAtPixel(evt.pixel, (f) => f);
  if (!hit) {
    popup.setPosition(undefined);
    return;
  }

  const members = hit.get('features');
  if (members) {
    if (members.length === 1) {
      showCompanyPopup(members[0], evt.coordinate);
    } else if (members.length <= 12 || map.getView().getZoom() >= 11) {
      const sorted = [...members].sort((a, b) => a.get('rank') - b.get('rank'));
      popupContent.innerHTML = `
        <div class="popup-title">该区域共 ${sorted.length} 家企业</div>
        <div class="popup-cluster-list">
          ${sorted.map((f) => `
            <div class="popup-cluster-item" data-rank="${f.get('rank')}">
              #${f.get('rank')} ${f.get('name')} (${formatRevenue(f.get('revenue'))})
            </div>
          `).join('')}
        </div>
      `;
      popup.setPosition(evt.coordinate);
      popupContent.querySelectorAll('.popup-cluster-item').forEach((el) => {
        el.addEventListener('click', () => {
          const r = Number(el.dataset.rank);
          const target = sorted.find((f) => f.get('rank') === r);
          if (target) showCompanyPopup(target, target.getGeometry().getCoordinates());
        });
      });
    } else {
      map.getView().animate({
        center: evt.coordinate,
        zoom: Math.min(14, (map.getView().getZoom() || 5) + 2.5),
        duration: 450,
      });
    }
  } else {
    // WebGLVector single feature
    const rank = hit.get('rank');
    webglLayer.updateStyleVariables({ highlightedRank: rank });
    showCompanyPopup(hit, evt.coordinate);
  }
});

// Hover cursor & WebGL highlight
map.on('pointermove', (evt) => {
  if (evt.dragging) return;
  const hit = map.forEachFeatureAtPixel(evt.pixel, (f) => f);
  map.getTargetElement().style.cursor = hit ? 'pointer' : '';
  if (currentMode === 'webgl') {
    webglLayer.updateStyleVariables({
      highlightedRank: hit ? hit.get('rank') : -1,
    });
  }
});

function renderList(features) {
  const listEl = document.getElementById('company-list');
  const slice = features.slice(0, 200);
  listEl.innerHTML = slice.map((f) => {
    const rank = f.get('rank');
    const name = f.get('name');
    const city = f.get('city');
    const rev = f.get('revenue');
    const badgeClass = rank <= 10 ? 'top10' : rank <= 50 ? 'top50' : '';
    return `
      <div class="company-item" data-rank="${rank}">
        <div class="rank-badge ${badgeClass}">${rank}</div>
        <div class="company-info">
          <div class="company-name" title="${name}">${name}</div>
          <div class="company-meta">
            <span>${city}</span>
            <span>${formatRevenue(rev)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('') + (features.length > 200
    ? `<div style="text-align:center;padding:10px;font-size:12px;color:#64748b;">仅显示前 200 条，共 ${features.length} 家（可使用搜索精准定位）</div>`
    : '');

  listEl.querySelectorAll('.company-item').forEach((el) => {
    el.addEventListener('click', () => {
      const r = Number(el.dataset.rank);
      const target = allFeatures.find((f) => f.get('rank') === r);
      if (!target) return;
      const coords = target.getGeometry().getCoordinates();
      map.getView().animate({ center: coords, zoom: 11, duration: 550 });
      if (currentMode === 'webgl') {
        webglLayer.updateStyleVariables({ highlightedRank: r });
      }
      showCompanyPopup(target, coords);
    });
  });
}

function applyFilters(fitExtent = false) {
  const kw = searchKeyword.trim().toLowerCase();
  const filtered = allFeatures.filter((f) => {
    const r = f.get('rank');
    if (r < minRank || r > maxRank) return false;
    if (selectedProvince !== 'all' && f.get('province') !== selectedProvince) return false;
    if (!kw) return true;
    return (
      f.get('name').toLowerCase().includes(kw) ||
      f.get('city').toLowerCase().includes(kw) ||
      (f.get('province') || '').toLowerCase().includes(kw) ||
      String(r) === kw
    );
  });

  rawSource.clear(true);
  rawSource.addFeatures(filtered);
  webglLayer.updateStyleVariables({ minRank, maxRank });
  provinceLayer.changed();
  renderList(filtered);

  if (fitExtent) {
    if (selectedProvince === 'all') {
      map.getView().animate({ center: [104.5, 35.8], zoom: 4.5, duration: 500 });
    } else {
      const provFeat = provinceSource
        .getFeatures()
        .find((f) => (f.get('name') || '').startsWith(selectedProvince));
      const extent = provFeat ? provFeat.getGeometry().getExtent() : (filtered.length > 0 ? rawSource.getExtent() : null);
      if (extent) {
        map.getView().fit(extent, {
          padding: [50, 50, 50, 50],
          duration: 500,
          maxZoom: 10,
        });
      }
    }
  }

  if (fitExtent) {
    if (selectedProvince === 'all') {
      map.getView().animate({ center: [104.5, 35.8], zoom: 4.5, duration: 500 });
    } else {
      const provFeat = provinceSource
        .getFeatures()
        .find((f) => (f.get('name') || '').startsWith(selectedProvince));
      const extent = provFeat ? provFeat.getGeometry().getExtent() : (filtered.length > 0 ? rawSource.getExtent() : null);
      if (extent) {
        map.getView().fit(extent, {
          padding: [50, 50, 50, 50],
          duration: 500,
          maxZoom: 10,
        });
      }
    }
  }
}

function updateSegmentedThumb(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const thumb = container.querySelector('.el-segmented__item-selected');
  const activeItem = container.querySelector('.el-segmented__item.is-selected');
  if (thumb && activeItem) {
    thumb.style.width = `${activeItem.offsetWidth}px`;
    thumb.style.transform = `translateX(${activeItem.offsetLeft}px)`;
  }
}

// Basemap Switcher (Element Plus Segmented style)
document.getElementById('basemap-switcher').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-basemap]');
  if (!btn) return;
  const basemap = btn.dataset.basemap;
  document.querySelectorAll('#basemap-switcher .el-segmented__item').forEach((b) => b.classList.remove('is-selected'));
  btn.classList.add('is-selected');
  updateSegmentedThumb('basemap-switcher');

  tdtVecLayer.setVisible(basemap === 'tdt-vec');
  tdtCvaLayer.setVisible(basemap === 'tdt-vec');
  tdtImgLayer.setVisible(basemap === 'tdt-img');
  tdtCiaLayer.setVisible(basemap === 'tdt-img');
});

// Mode Switcher (Element Plus Segmented style)
document.getElementById('mode-switcher').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-mode]');
  if (!btn) return;
  currentMode = btn.dataset.mode;
  document.querySelectorAll('#mode-switcher .el-segmented__item').forEach((b) => b.classList.remove('is-selected'));
  btn.classList.add('is-selected');
  updateSegmentedThumb('mode-switcher');

  clusterLayer.setVisible(currentMode === 'cluster');
  webglLayer.setVisible(currentMode === 'webgl');
  heatmapLayer.setVisible(currentMode === 'heatmap');
  popup.setPosition(undefined);
});

// Initialize segmented thumb positions
requestAnimationFrame(() => {
  updateSegmentedThumb('basemap-switcher');
  updateSegmentedThumb('mode-switcher');
});
window.addEventListener('resize', () => {
  updateSegmentedThumb('basemap-switcher');
  updateSegmentedThumb('mode-switcher');
});

// Tier Filter
document.getElementById('tier-filter').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-min]');
  if (!btn) return;
  minRank = Number(btn.dataset.min);
  maxRank = Number(btn.dataset.max);
  document.querySelectorAll('#tier-filter button').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  applyFilters();
});

// Province Filter
document.getElementById('province-filter').addEventListener('change', (e) => {
  selectedProvince = e.target.value;
  popup.setPosition(undefined);
  applyFilters(true);
});

// Search Input
document.getElementById('search-input').addEventListener('input', (e) => {
  searchKeyword = e.target.value;
  applyFilters(false);
});

// Load GeoJSON Data
fetch(`${import.meta.env.BASE_URL}data/companies.geojson`)
  .then((res) => res.json())
  .then((geojson) => {
    allFeatures = formatGeoJSON.readFeatures(geojson);
    const totalRevWan = allFeatures.reduce((sum, f) => sum + (f.get('revenue') || 0), 0);
    const cities = new Set(allFeatures.map((f) => f.get('city')).filter((c) => c && c !== '未知'));

    // Populate province dropdown sorted by company count descending
    const provCounts = {};
    allFeatures.forEach((f) => {
      const p = f.get('province') || '其他';
      provCounts[p] = (provCounts[p] || 0) + 1;
    });
    const provSelect = document.getElementById('province-filter');
    Object.entries(provCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([prov, count]) => {
        const opt = document.createElement('option');
        opt.value = prov;
        opt.textContent = `${prov} (${count})`;
        provSelect.appendChild(opt);
      });

    document.getElementById('stat-count').textContent = String(allFeatures.length);
    document.getElementById('stat-rev').textContent = (totalRevWan / 100000000).toFixed(2);
    document.getElementById('stat-cities').textContent = String(cities.size);

    applyFilters();
  })
  .catch((err) => {
    console.error('Failed to load companies.geojson:', err);
  });
