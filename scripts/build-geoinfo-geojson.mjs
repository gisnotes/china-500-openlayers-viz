import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const CSV_PATH = path.join(ROOT_DIR, 'raw-data', '2025中国地理信息产业百强企业名录.csv');
const CATALOG_PATH = path.join(ROOT_DIR, 'public', 'data', 'city-catalog.json');
const OUT_PATH = path.join(ROOT_DIR, 'public', 'data', 'geoinfo-top100.geojson');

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

function classifyTrack(rawTrack) {
  const t = rawTrack || '';

  if (/地图编制|地图出版|空间数据服务|地理数据|海西地理信息|地理信息服务|空间信息数据/.test(t)) {
    return '地图出版与空间数据服务';
  }
  if (/电网|电力|水利|水电|交通|矿山|海洋/.test(t)) {
    return '能源交通水利专业 GIS';
  }
  if (/北斗|导航|位置|高精地图|车载|智能座舱|互联网地图|物流地图|航空电子/.test(t)) {
    return '北斗导航与位置服务';
  }
  if (/遥感|卫星|无人机|航空摄影|航测|空天信息|低空经济/.test(t)) {
    return '遥感卫星与航空摄影';
  }
  if (/自然资源|国土|不动产|土地|农业农村/.test(t)) {
    return '自然资源与国土空间治理';
  }
  if (/智慧城市|CIM|数字孪生|一网统管|地下管网|地下管线|智慧水务|智慧管网|智慧安防|政务信息化/.test(t)) {
    return '智慧城市与数字孪生';
  }
  if (/GIS|平台软件|空间分析|时空信息软件|时空信息服务|空间信息应用|工业软件/.test(t)) {
    return 'GIS 平台与空间软件';
  }
  if (/测绘|勘察|勘测|实景三维|岩土|工程测量|监测|文物保护/.test(t)) {
    return '测绘勘测与实景三维';
  }

  return 'GIS 平台与空间软件';
}

function main() {
  const csvRaw = fs.readFileSync(CSV_PATH, 'utf8');
  const records = parseCsv(csvRaw);
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  const cityLookup = new Map();
  for (const entry of catalog) {
    cityLookup.set(entry.city, entry);
    if (Array.isArray(entry.aliases)) {
      for (const alias of entry.aliases) {
        cityLookup.set(alias, entry);
      }
    }
  }

  const nameCounts = new Map();
  const unmatchedCities = [];
  const citiesSet = new Set();
  const provincesSet = new Set();
  const categoriesCount = new Map();
  const rawTracksSet = new Set();
  const features = [];

  for (const rec of records) {
    const rank = Number(rec['排名']);
    const name = rec['企业名称'];
    const cityName = rec['总部城市'];
    const rawTrack = rec['核心业务赛道'];

    nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
    if (rawTrack) rawTracksSet.add(rawTrack);

    const cityEntry = cityLookup.get(cityName);
    if (!cityEntry) {
      unmatchedCities.push({ rank, name, cityName });
      continue;
    }

    const category = classifyTrack(rawTrack);
    categoriesCount.set(category, (categoriesCount.get(category) || 0) + 1);
    citiesSet.add(cityEntry.city);
    provincesSet.add(cityEntry.province);

    features.push({
      type: 'Feature',
      id: `geoinfo:${rank}`,
      geometry: {
        type: 'Point',
        coordinates: [...cityEntry.coordinates],
      },
      properties: {
        enterpriseId: `geoinfo:${rank}`,
        dataset: 'geoinfo',
        sourceIndex: rank,
        rank,
        name,
        city: cityEntry.city,
        province: cityEntry.province,
        cityId: cityEntry.cityId,
        category,
        rawTrack,
        geocodeSource: 'city-center',
      },
    });
  }

  const duplicateNames = [...nameCounts.entries()].filter(([, c]) => c > 1).map(([n]) => n);

  console.log('=== 地理信息百强数据校验结果 ===');
  console.log(`记录总数：${records.length}`);
  console.log(`企业名称唯一数：${nameCounts.size}`);
  console.log(`覆盖城市数：${citiesSet.size}`);
  console.log(`覆盖省级地区数：${provincesSet.size}`);
  console.log(`原始赛道数：${rawTracksSet.size}`);
  console.log(`归并业务大类数：${categoriesCount.size}`);
  console.log('业务大类分布：', Object.fromEntries([...categoriesCount.entries()].sort((a, b) => b[1] - a[1])));
  console.log(`未能匹配城市目录的记录数：${unmatchedCities.length}`);
  console.log(`重复企业名称：${duplicateNames.length}`);

  if (unmatchedCities.length > 0) {
    console.error('未匹配城市详情:', unmatchedCities);
  }
  if (
    records.length !== 100 ||
    nameCounts.size !== 100 ||
    unmatchedCities.length > 0 ||
    duplicateNames.length > 0
  ) {
    process.exitCode = 1;
    return;
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify({ type: 'FeatureCollection', features }, null, 2) + '\n', 'utf8');
  console.log(`已生成：${OUT_PATH}`);
}

main();
