import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const CSV_PATH = path.join(ROOT_DIR, 'raw-data', '河南郑州及全国WebGIS重点企业名录(2025-2026汇总).csv');
const CATALOG_PATH = path.join(ROOT_DIR, 'public', 'data', 'city-catalog.json');
const OUT_PATH = path.join(ROOT_DIR, 'public', 'data', 'webgis-focus.geojson');

function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0];
  return rows.slice(1).map((values) => {
    const record = {};
    headers.forEach((h, idx) => {
      record[h] = values[idx] ?? '';
    });
    return record;
  });
}

function classifyTech(rawCategory, direction) {
  const text = `${rawCategory} ${direction}`;
  if (/纯GIS基础平台|SuperMap|MapGIS|GeoScene|KQGIS/.test(text)) {
    return 'GIS 基础平台与 WebGIS 引擎';
  }
  if (/高精地图|位置大数据|互联网地图|地图引擎|商业位置智能|百度地图/.test(text)) {
    return '地图、导航与位置智能';
  }
  if (/水利|水务|电网|矿山|应急|生命线|交通水利/.test(text)) {
    return '水利、能源、城市安全等行业 GIS';
  }
  if (/遥感|空天信息|数字地球|卫星|气象/.test(text)) {
    return '遥感、空天信息与时空大数据';
  }
  if (/实景三维|数字孪生|CIM|摄影测量|视频孪生|倾斜摄影|DTS/.test(text)) {
    return '三维 GIS、实景三维、CIM 与数字孪生';
  }
  if (/自然资源|不动产|政务|数字政府|土地确权|农业农村/.test(text)) {
    return '自然资源、政务与不动产 GIS';
  }
  if (/测绘|勘察|岩土|规划设计/.test(text)) {
    return '测绘勘察与规划设计';
  }
  return '三维 GIS、实景三维、CIM 与数字孪生';
}

function classifyRegionRole(rawCity, rawCategory) {
  if (rawCity.includes('/')) return '郑州分支或双城企业';
  if (rawCategory.includes('重点机构')) return '郑州重点机构';
  if (rawCity === '郑州') return '郑州本地企业';
  return '全国重点企业';
}

function parseEvidence(evidenceText) {
  const tags = [];
  const geoinfoMatch = evidenceText.match(/2025百强\(第(\d+)名\)/);
  const geoinfoRank = geoinfoMatch ? Number(geoinfoMatch[1]) : null;
  const growthMatch = evidenceText.match(/成长性\(第(\d+)名\)/);
  const growthRank = growthMatch ? Number(growthMatch[1]) : null;

  if (geoinfoRank !== null) {
    tags.push('2025 地理信息百强');
    tags.push('与地信百强重合');
  } else {
    tags.push('WebGIS 专题新增');
  }
  if (growthRank !== null) {
    tags.push('2025 最具成长性');
  }
  if (/2026/.test(evidenceText)) {
    tags.push('2026 营收或调研名单');
  }
  if (/协会|科研院所|主力|龙头|知名/.test(evidenceText)) {
    tags.push('行业协会或重点机构');
  }

  return {
    tags,
    geoinfoRank,
    growthRank,
    isGeoinfoOverlap: geoinfoRank !== null,
    hasGrowth: growthRank !== null,
    has2026Survey: /2026/.test(evidenceText),
  };
}

function main() {
  const csvRaw = fs.readFileSync(CSV_PATH, 'utf8');
  const records = parseCsv(csvRaw);
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  const cityLookup = new Map();
  for (const entry of catalog) {
    cityLookup.set(entry.city, entry);
  }

  const nameSet = new Set();
  const hqCities = new Set();
  const techCounts = new Map();
  let zzCount = 0;
  let overlapCount = 0;
  const features = [];

  for (const rec of records) {
    const sourceIndex = Number(rec['序号']);
    const name = rec['企业名称'];
    const rawCity = rec['所在城市'];
    const rawFilterCategory = rec['筛选类别'];
    const evidenceText = rec['榜单及资质依据'];
    const businessDirection = rec['主营业务与技术方向'];

    nameSet.add(name);

    const isDualCity = rawCity.includes('/');
    const hqCityName = isDualCity ? rawCity.split('/')[0].trim() : rawCity;
    const relatedCities = isDualCity ? rawCity.split('/').map((c) => c.trim()) : [hqCityName];
    const isZhengzhouRelated = relatedCities.includes('郑州');
    if (isZhengzhouRelated) zzCount++;

    const cityEntry = cityLookup.get(hqCityName);
    if (!cityEntry) {
      console.error('Unmatched city:', hqCityName);
      process.exit(1);
    }
    hqCities.add(cityEntry.city);

    const techCategory = classifyTech(rawFilterCategory, businessDirection);
    techCounts.set(techCategory, (techCounts.get(techCategory) || 0) + 1);

    const regionRole = classifyRegionRole(rawCity, rawFilterCategory);
    const ev = parseEvidence(evidenceText);
    if (ev.isGeoinfoOverlap) overlapCount++;

    features.push({
      type: 'Feature',
      id: `webgis:${sourceIndex}`,
      geometry: {
        type: 'Point',
        coordinates: [...cityEntry.coordinates],
      },
      properties: {
        enterpriseId: `webgis:${sourceIndex}`,
        dataset: 'webgis',
        sourceIndex,
        name,
        city: cityEntry.city,
        province: cityEntry.province,
        cityId: cityEntry.cityId,
        rawCity,
        relatedCities,
        isDualCity,
        isZhengzhouRelated,
        regionRole,
        techCategory,
        rawFilterCategory,
        evidenceText,
        businessDirection,
        evidenceTags: ev.tags,
        geoinfoRank: ev.geoinfoRank,
        growthRank: ev.growthRank,
        isGeoinfoOverlap: ev.isGeoinfoOverlap,
        hasGrowth: ev.hasGrowth,
        has2026Survey: ev.has2026Survey,
        geocodeSource: 'city-center',
      },
    });
  }

  console.log('=== WebGIS 专题数据校验结果 ===');
  console.log(`记录总数：${records.length}`);
  console.log(`企业名称唯一数：${nameSet.size}`);
  console.log(`总部城市数：${hqCities.size}`);
  console.log(`郑州关联企业数：${zzCount}`);
  console.log(`与地信百强重合：${overlapCount}，专题新增：${records.length - overlapCount}`);
  console.log(`技术大类数：${techCounts.size}`);
  console.log('技术大类分布：', Object.fromEntries([...techCounts.entries()].sort((a, b) => b[1] - a[1])));

  if (records.length !== 42 || nameSet.size !== 42 || techCounts.size !== 7) {
    process.exitCode = 1;
    return;
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify({ type: 'FeatureCollection', features }, null, 2) + '\n', 'utf8');
  console.log(`已生成：${OUT_PATH}`);
}

main();
