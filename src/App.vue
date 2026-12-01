<template>
  <div ref="appShellRef" class="app-shell" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
    <div
      v-if="mobileSheetOpen"
      class="mobile-backdrop"
      @click="mobileSheetOpen = false"
    ></div>

    <aside class="sidebar" :class="{ 'is-mobile-open': mobileSheetOpen }">
      <header class="sidebar-header">
        <div class="sidebar-header-top">
          <div>
            <h1>2026中国企业500强</h1>
            <p class="subtitle">企业总部地理分布与营业收入可视化</p>
          </div>
          <el-button
            class="mobile-close-btn"
            text
            circle
            size="small"
            aria-label="收起榜单"
            @click="mobileSheetOpen = false"
          >
            ✕
          </el-button>
        </div>
        <div class="stats-grid">
          <div class="stat-card">
            <span class="stat-label">上榜企业</span>
            <strong>{{ allFeatures.length }}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">总营收(万亿)</span>
            <strong>{{ totalRevenueTrillion }}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">覆盖城市</span>
            <strong>{{ cityCount }}</strong>
          </div>
        </div>
      </header>

      <section class="controls-panel">
        <div class="control-group">
          <label class="control-label">图层模式</label>
          <el-segmented v-model="currentMode" :options="modeOptions" block />
        </div>

        <div class="control-group">
          <label class="control-label">排名区间</label>
          <el-segmented
            v-model="selectedTier"
            :options="tierOptions"
            size="small"
            block
            class="tier-segmented"
          />
        </div>

        <div class="control-group">
          <label class="control-label">省份筛选与搜索</label>
          <div class="filter-row">
            <el-select
              v-model="selectedProvince"
              filterable
              clearable
              placeholder="全部省份"
              class="province-select"
              @clear="selectedProvince = 'all'"
            >
              <el-option label="全部省份 (500)" value="all" />
              <el-option
                v-for="item in provinceOptions"
                :key="item.name"
                :label="`${item.name} (${item.count})`"
                :value="item.name"
              />
            </el-select>
            <el-input
              v-model="searchKeyword"
              clearable
              placeholder="搜索企业、城市或排名..."
            />
          </div>
        </div>
      </section>

      <div class="list-toolbar">
        <span class="list-title">企业榜单 · {{ filteredCount }}家</span>
        <el-button
          v-if="hasActiveFilters"
          link
          type="primary"
          size="small"
          @click="resetFilters"
        >
          重置筛选
        </el-button>
      </div>

      <el-scrollbar class="company-list">
        <div v-if="loading" class="list-state">
          <el-skeleton :rows="6" animated />
        </div>
        <div v-else-if="loadError" class="list-state">
          <el-alert
            title="企业数据加载失败"
            :description="loadError"
            type="error"
            show-icon
            :closable="false"
          />
          <el-button type="primary" size="small" class="retry-btn" @click="loadCompanies">
            重新加载
          </el-button>
        </div>
        <el-empty
          v-else-if="displayedCompanies.length === 0"
          description="未找到匹配企业"
          :image-size="64"
        />
        <template v-else>
          <button
            v-for="item in displayedCompanies"
            :key="item.rank"
            type="button"
            class="company-item"
            :class="{ 'is-active': selectedRank === item.rank }"
            @click="flyToCompany(item.rank)"
          >
            <el-tag
              :type="rankTagType(item.rank)"
              effect="dark"
              size="small"
              class="rank-tag"
            >
              {{ item.rank }}
            </el-tag>
            <div class="company-info">
              <div class="company-name" :title="item.name">{{ item.name }}</div>
              <div class="company-meta">
                <span>{{ item.city }}</span>
                <span>{{ formatRevenue(item.revenue) }}</span>
              </div>
            </div>
          </button>
        </template>
      </el-scrollbar>

      <div v-if="!loading && !loadError && filteredCount > pageSize" class="list-pagination">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="filteredCount"
          size="small"
          layout="prev, pager, next"
          :pager-count="5"
          background
        />
      </div>
    </aside>

    <main class="map-container">
      <div ref="mapRef" class="map" tabindex="0"></div>

      <!-- PC 端侧栏折叠/展开按钮 -->
      <el-button
        class="sidebar-toggle-btn"
        size="small"
        :title="sidebarCollapsed ? '展开企业榜单' : '收起企业榜单'"
        :aria-label="sidebarCollapsed ? '展开企业榜单' : '收起企业榜单'"
        @click="toggleSidebar"
      >
        {{ sidebarCollapsed ? '› 榜单' : '‹' }}
      </el-button>

      <!-- 手机端底部悬浮唤起榜单按钮 -->
      <el-button
        type="primary"
        round
        class="mobile-drawer-btn"
        @click="mobileSheetOpen = true"
      >
        企业榜单 · {{ filteredCount }}
      </el-button>

      <div v-if="loading" class="map-status-overlay">
        <span class="map-status-spinner"></span>
        <span>正在加载企业地理数据...</span>
      </div>
      <div v-else-if="loadError" class="map-status-overlay is-error">
        <span>地理数据加载失败</span>
        <el-button type="primary" size="small" @click="loadCompanies">重新加载</el-button>
      </div>

      <!-- 独立悬浮天地图底图切换组件 (Element Plus Segmented) -->
      <div class="basemap-floating">
        <el-segmented v-model="currentBasemap" :options="basemapOptions" />
      </div>

      <el-card class="legend" shadow="always" body-style="padding: 10px 12px">
        <template v-if="currentMode === 'heatmap'">
          <div class="legend-title">营收热力密度</div>
          <div class="heatmap-bar"></div>
          <div class="heatmap-labels">
            <span>低</span>
            <span>高</span>
          </div>
          <div class="legend-note">按企业营业收入对数加权</div>
        </template>
        <template v-else>
          <div class="legend-title">企业排名</div>
          <div class="legend-row"><span class="dot" style="background:#ef4444"></span> 1 – 50 名</div>
          <div class="legend-row"><span class="dot" style="background:#f97316"></span> 51 – 200 名</div>
          <div class="legend-row"><span class="dot" style="background:#3b82f6"></span> 201 – 500 名</div>
          <div v-if="currentMode === 'cluster'" class="legend-note">聚合圆内数字表示企业数量</div>
        </template>
      </el-card>
    </main>

    <!-- OpenLayers Popup Overlay -->
    <div ref="popupRef" class="ol-popup">
      <el-button
        class="ol-popup-closer"
        text
        circle
        size="small"
        aria-label="关闭"
        @click="closePopup"
      >
        ×
      </el-button>
      <div v-if="popupData?.type === 'single'">
        <div class="popup-title">#{{ popupData.rank }} {{ popupData.name }}</div>
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="营业收入">
            {{ formatRevenue(popupData.revenue) }}
          </el-descriptions-item>
          <el-descriptions-item label="总部城市">
            {{ popupData.province }} · {{ popupData.city }}
          </el-descriptions-item>
          <el-descriptions-item label="坐标来源">
            <el-tag size="small" type="info">{{ popupData.geocodeSource }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <div v-else-if="popupData?.type === 'cluster'">
        <div class="popup-title">该区域共 {{ popupData.items.length }} 家企业</div>
        <el-scrollbar max-height="200px">
          <div class="popup-cluster-list">
            <button
              v-for="c in popupData.items"
              :key="c.rank"
              type="button"
              class="popup-cluster-item"
              @click="flyToCompany(c.rank)"
            >
              #{{ c.rank }} {{ c.name }} ({{ formatRevenue(c.revenue) }})
            </button>
          </div>
        </el-scrollbar>
      </div>
    </div>
  </div>
</template>

<script setup>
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
import { boundingExtent } from 'ol/extent.js';
import { defaults as defaultControls, FullScreen, MousePosition, ScaleLine } from 'ol/control.js';
import { createStringXY } from 'ol/coordinate.js';
import Style from 'ol/style/Style.js';
import CircleStyle from 'ol/style/Circle.js';
import Fill from 'ol/style/Fill.js';
import Stroke from 'ol/style/Stroke.js';
import Text from 'ol/style/Text.js';

useGeographic();

const TDT_KEY = import.meta.env.VITE_TDT_KEY || '';
const formatGeoJSON = new GeoJSON();

const appShellRef = ref(null);
const mapRef = ref(null);
const popupRef = ref(null);

const currentBasemap = ref('tdt-vec');
const currentMode = ref('cluster');
const selectedTier = ref('all');
const selectedProvince = ref('all');
const searchKeyword = ref('');

const basemapOptions = [
  { label: '矢量', value: 'tdt-vec' },
  { label: '影像', value: 'tdt-img' },
];

const modeOptions = [
  { label: '聚合分布', value: 'cluster' },
  { label: 'WebGL 点位', value: 'webgl' },
  { label: '营收热力图', value: 'heatmap' },
];

const tierOptions = [
  { label: '全部', value: 'all', min: 1, max: 500 },
  { label: '前50', value: 'top50', min: 1, max: 50 },
  { label: '前100', value: 'top100', min: 1, max: 100 },
  { label: '101–300', value: 'mid', min: 101, max: 300 },
  { label: '301–500', value: 'tail', min: 301, max: 500 },
];

const allFeatures = shallowRef([]);
const filteredFeatures = shallowRef([]);
const provinceOptions = ref([]);
const popupData = ref(null);
const selectedRank = ref(null);
const loading = ref(true);
const loadError = ref('');
const currentPage = ref(1);
const pageSize = 50;
const sidebarCollapsed = ref(false);
const mobileSheetOpen = ref(false);

const hasActiveFilters = computed(
  () =>
    selectedTier.value !== 'all' ||
    (selectedProvince.value && selectedProvince.value !== 'all') ||
    searchKeyword.value.trim() !== ''
);

const totalRevenueTrillion = computed(() => {
  const sum = allFeatures.value.reduce((acc, f) => acc + (f.get('revenue') || 0), 0);
  return sum ? (sum / 100000000).toFixed(2) : '--';
});

const cityCount = computed(() => {
  const set = new Set(allFeatures.value.map((f) => f.get('city')).filter((c) => c && c !== '未知'));
  return set.size || '--';
});

const filteredCount = computed(() => filteredFeatures.value.length);

const displayedCompanies = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return filteredFeatures.value.slice(start, start + pageSize).map((f) => ({
    rank: f.get('rank'),
    name: f.get('name'),
    city: f.get('city'),
    revenue: f.get('revenue'),
  }));
});

function formatRevenue(wanYuan) {
  const yi = wanYuan / 10000;
  return yi >= 10000 ? `${(yi / 10000).toFixed(2)} 万亿元` : `${yi.toFixed(1)} 亿元`;
}

function rankTagType(rank) {
  if (rank <= 50) return 'danger';
  if (rank <= 200) return 'warning';
  return 'primary';
}

function resetFilters() {
  selectedTier.value = 'all';
  selectedProvince.value = 'all';
  searchKeyword.value = '';
  selectedRank.value = null;
  closePopup();
}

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

let map;
let popupOverlay;
let tdtVecLayer, tdtCvaLayer, tdtImgLayer, tdtCiaLayer;
let provinceSource, provinceLayer;
let rawSource, clusterLayer, webglLayer, heatmapLayer;

function closePopup() {
  popupOverlay?.setPosition(undefined);
  popupData.value = null;
}

function showSinglePopup(feature, coord) {
  const rank = feature.get('rank');
  selectedRank.value = rank;
  popupData.value = {
    type: 'single',
    rank,
    name: feature.get('name'),
    revenue: feature.get('revenue'),
    city: feature.get('city'),
    province: feature.get('province') || '',
    geocodeSource: feature.get('geocodeSource'),
  };
  popupOverlay.setPosition(coord || feature.getGeometry().getCoordinates());
}

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value;
  setTimeout(() => {
    map?.updateSize();
  }, 260);
}

function flyToCompany(rank) {
  const target = allFeatures.value.find((f) => f.get('rank') === rank);
  if (!target) return;
  const coords = target.getGeometry().getCoordinates();
  map.getView().animate({ center: coords, zoom: 11, duration: 550 });
  if (currentMode.value === 'webgl') {
    webglLayer.updateStyleVariables({ highlightedRank: rank });
  }
  showSinglePopup(target, coords);
  mobileSheetOpen.value = false;
}

function applyFilters(fitExtent = false) {
  const tier = tierOptions.find((t) => t.value === selectedTier.value) || tierOptions[0];
  const prov = selectedProvince.value || 'all';
  const kw = searchKeyword.value.trim().toLowerCase();

  const filtered = allFeatures.value.filter((f) => {
    const r = f.get('rank');
    if (r < tier.min || r > tier.max) return false;
    if (prov !== 'all' && f.get('province') !== prov) return false;
    if (!kw) return true;
    return (
      f.get('name').toLowerCase().includes(kw) ||
      f.get('city').toLowerCase().includes(kw) ||
      (f.get('province') || '').toLowerCase().includes(kw) ||
      String(r) === kw
    );
  });

  currentPage.value = 1;
  filteredFeatures.value = filtered;
  rawSource.clear(true);
  rawSource.addFeatures(filtered);
  webglLayer.updateStyleVariables({ minRank: tier.min, maxRank: tier.max });
  provinceLayer.changed();

  if (fitExtent) {
    if (prov === 'all') {
      map.getView().animate({ center: [104.5, 35.8], zoom: 4.5, duration: 500 });
    } else {
      const provFeat = provinceSource
        .getFeatures()
        .find((f) => (f.get('name') || '').startsWith(prov));
      const extent = provFeat
        ? provFeat.getGeometry().getExtent()
        : filtered.length > 0
          ? rawSource.getExtent()
          : null;
      if (extent) {
        map.getView().fit(extent, { padding: [50, 50, 50, 50], duration: 500, maxZoom: 10 });
      }
    }
  }
}

watch(currentBasemap, (val) => {
  tdtVecLayer.setVisible(val === 'tdt-vec');
  tdtCvaLayer.setVisible(val === 'tdt-vec');
  tdtImgLayer.setVisible(val === 'tdt-img');
  tdtCiaLayer.setVisible(val === 'tdt-img');
});

watch(currentMode, (val) => {
  clusterLayer.setVisible(val === 'cluster');
  webglLayer.setVisible(val === 'webgl');
  heatmapLayer.setVisible(val === 'heatmap');
  closePopup();
});

watch(selectedTier, () => applyFilters(false));
watch(selectedProvince, () => {
  closePopup();
  applyFilters(true);
});
let searchTimer = null;
watch(searchKeyword, () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    applyFilters(false);
  }, 150);
});

async function loadCompanies() {
  loading.value = true;
  loadError.value = '';
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/companies.geojson`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const geojson = await res.json();
    const features = formatGeoJSON.readFeatures(geojson);
    allFeatures.value = features;

    const provCounts = {};
    features.forEach((f) => {
      const p = f.get('province') || '其他';
      provCounts[p] = (provCounts[p] || 0) + 1;
    });
    provinceOptions.value = Object.entries(provCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    applyFilters(false);
  } catch (err) {
    console.error('Failed to load companies.geojson:', err);
    loadError.value = err?.message || '网络请求失败，请检查网络连接后重试';
  } finally {
    loading.value = false;
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape') {
    closePopup();
  }
}

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer);
  window.removeEventListener('keydown', handleKeydown);
});

onMounted(() => {
  tdtVecLayer = createTdtLayer('vec_w', true);
  tdtCvaLayer = createTdtLayer('cva_w', true);
  tdtImgLayer = createTdtLayer('img_w', false);
  tdtCiaLayer = createTdtLayer('cia_w', false);

  rawSource = new VectorSource();

  provinceSource = new VectorSource({
    url: `${import.meta.env.BASE_URL}data/china-provinces.topojson`,
    format: new TopoJSON(),
  });

  provinceLayer = new VectorLayer({
    source: provinceSource,
    style: (feature) => {
      const provName = feature.get('name') || '';
      const prov = selectedProvince.value || 'all';
      if (prov !== 'all' && provName.startsWith(prov)) {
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

  const clusterSource = new Cluster({
    distance: 42,
    minDistance: 8,
    source: rawSource,
  });

  const clusterStyleCache = {};
  clusterLayer = new VectorLayer({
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
          size > 100
            ? 'rgba(220, 38, 38, 0.88)'
            : size > 25
              ? 'rgba(234, 88, 12, 0.88)'
              : size > 8
                ? 'rgba(37, 99, 235, 0.88)'
                : 'rgba(14, 165, 233, 0.88)';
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

  webglLayer = new WebGLVectorLayer({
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
          'circle-radius': ['interpolate', ['linear'], ['get', 'rank'], 1, 11, 50, 8, 200, 6, 500, 4.5],
          'circle-fill-color': [
            'interpolate',
            ['linear'],
            ['get', 'rank'],
            1,
            '#ef4444',
            50,
            '#f97316',
            200,
            '#3b82f6',
            500,
            '#06b6d4',
          ],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.2,
        },
      },
    ],
  });

  heatmapLayer = new HeatmapLayer({
    source: rawSource,
    visible: false,
    blur: 20,
    radius: 14,
    weight: (feature) => {
      const rev = feature.get('revenue') || 4793562;
      return Math.min(1, Math.max(0.15, (Math.log10(rev) - 6.6) / 2.1));
    },
  });

  popupOverlay = new Overlay({
    element: popupRef.value,
    autoPan: { animation: { duration: 250 } },
  });

  map = new Map({
    target: mapRef.value,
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
    overlays: [popupOverlay],
    controls: defaultControls({ attributionOptions: { collapsible: true } }).extend([
      new ScaleLine({ units: 'metric' }),
      new FullScreen({ source: appShellRef.value }),
      new MousePosition({
        coordinateFormat: createStringXY(4),
        projection: 'EPSG:4326',
        wrapX: true,
        placeholder: '',
      }),
    ]),
    view: new View({
      center: [104.5, 35.8],
      zoom: 4.5,
      minZoom: 3,
      maxZoom: 18,
    }),
  });

  map.on('singleclick', (evt) => {
    const hit = map.forEachFeatureAtPixel(evt.pixel, (f) => f);
    if (!hit) {
      closePopup();
      return;
    }

    const members = hit.get('features');
    if (members) {
      if (members.length === 1) {
        showSinglePopup(members[0], evt.coordinate);
      } else {
        const view = map.getView();
        const zoom = view.getZoom() || 5;
        const extent = boundingExtent(members.map((m) => m.getGeometry().getCoordinates()));
        const canExpand =
          zoom < 16 && (extent[2] - extent[0] > 0.0002 || extent[3] - extent[1] > 0.0002);

        if (canExpand) {
          closePopup();
          view.fit(extent, {
            duration: 450,
            padding: [60, 60, 60, 60],
            maxZoom: 16,
          });
        } else {
          const sorted = [...members]
            .sort((a, b) => a.get('rank') - b.get('rank'))
            .map((f) => ({
              rank: f.get('rank'),
              name: f.get('name'),
              revenue: f.get('revenue'),
            }));
          popupData.value = { type: 'cluster', items: sorted };
          popupOverlay.setPosition(evt.coordinate);
        }
      }
    } else if (hit.get('rank')) {
      webglLayer.updateStyleVariables({ highlightedRank: hit.get('rank') });
      showSinglePopup(hit, evt.coordinate);
    }
  });

  map.on('pointermove', (evt) => {
    if (evt.dragging) return;
    const hit = map.forEachFeatureAtPixel(evt.pixel, (f) => f);
    map.getTargetElement().style.cursor = hit ? 'pointer' : '';
    if (currentMode.value === 'webgl') {
      webglLayer.updateStyleVariables({
        highlightedRank: hit && hit.get('rank') ? hit.get('rank') : -1,
      });
    }
  });

  window.addEventListener('keydown', handleKeydown);
  loadCompanies();
});
</script>
