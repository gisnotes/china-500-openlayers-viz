import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const CSV_PATH = path.join(ROOT_DIR, 'raw-data', '国务院国资委101家中央企业名录汇总-v2.csv');
const CATALOG_PATH = path.join(ROOT_DIR, 'public', 'data', 'city-catalog.json');
const OUT_PATH = path.join(ROOT_DIR, 'public', 'data', 'sasac-central-enterprises.geojson');

/**
 * RFC 4180 compliant CSV parser supporting quoted fields, embedded commas, and escaped quotes.
 */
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
  const industriesSet = new Set();
  const features = [];

  for (const rec of records) {
    const sourceIndex = Number(rec['名录序号']);
    const name = rec['企业名称'];
    const cityName = rec['总部城市'];
    const industry = rec['所属行业大类'];
    const subsector = rec['细分领域'];
    const remark = rec['备注'] || '';

    nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
    if (industry) industriesSet.add(industry);

    const cityEntry = cityLookup.get(cityName);
    if (!cityEntry) {
      unmatchedCities.push({ sourceIndex, name, cityName });
      continue;
    }

    citiesSet.add(cityEntry.city);

    features.push({
      type: 'Feature',
      id: `sasac:${sourceIndex}`,
      geometry: {
        type: 'Point',
        coordinates: [...cityEntry.coordinates],
      },
      properties: {
        enterpriseId: `sasac:${sourceIndex}`,
        dataset: 'sasac',
        sourceIndex,
        name,
        city: cityEntry.city,
        province: cityEntry.province,
        cityId: cityEntry.cityId,
        industry,
        subsector,
        remark,
        geocodeSource: 'city-center',
      },
    });
  }

  const duplicateNames = [...nameCounts.entries()].filter(([, count]) => count > 1).map(([n]) => n);

  console.log('=== 央企名录数据校验结果 ===');
  console.log(`记录总数：${records.length}`);
  console.log(`企业名称唯一数：${nameCounts.size}`);
  console.log(`城市数：${citiesSet.size}`);
  console.log(`行业大类数：${industriesSet.size}`);
  console.log(`未能匹配城市目录的记录数：${unmatchedCities.length}`);
  console.log(`重复企业名称：${duplicateNames.length}`);

  if (unmatchedCities.length > 0) {
    console.error('未匹配城市详情:', unmatchedCities);
  }
  if (duplicateNames.length > 0) {
    console.error('重复企业名称详情:', duplicateNames);
  }

  if (
    records.length !== 101 ||
    nameCounts.size !== 101 ||
    unmatchedCities.length > 0 ||
    duplicateNames.length > 0
  ) {
    process.exitCode = 1;
    return;
  }

  const geojson = {
    type: 'FeatureCollection',
    features,
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(geojson, null, 2) + '\n', 'utf8');
  console.log(`已生成：${OUT_PATH}`);
}

main();
