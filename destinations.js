import { cityName, distance } from './greeting.js';

// Match the selected city as well as its location. Nearby districts have their own identities.
const destinations = [
  ['pisa', ['pisa'], 43.72, 10.4, 'Leaning Tower of Pisa', 'monuments'],
  ['giza', ['giza', 'al jīzah', 'الجيزة'], 30.01, 31.21, 'Giza pyramids', 'monuments'],
  ['agra', ['agra', 'āgra'], 27.18, 78.01, 'Taj Mahal', 'monuments'],
  ['rio', ['rio de janeiro'], -22.91, -43.18, 'Christ the Redeemer', 'monuments'],
  ['kuala-lumpur', ['kuala lumpur'], 3.14, 101.69, 'Petronas Twin Towers'],
  ['hong-kong', ['hong kong', '香港'], 22.32, 114.17, 'Bank of China Tower'],
  ['shanghai', ['shanghai', '上海'], 31.23, 121.47, 'Oriental Pearl Tower'],
  ['guangzhou', ['guangzhou', '广州', '廣州'], 23.13, 113.26, 'Canton Tower', 'canton'],
  ['new-york', ['new york', 'new york city'], 40.71, -74.01, 'Empire State Building'],
  ['london', ['london'], 51.51, -0.13, 'Elizabeth Tower'],
  ['taipei', ['taipei', 'taipei city', '臺北', '台北'], 25.03, 121.57, 'Taipei 101', 'asia'],
  ['tokyo', ['tokyo', 'tokyo prefecture', '東京'], 35.68, 139.69, 'Tokyo Tower', 'asia'],
  ['seoul', ['seoul', '서울'], 37.57, 126.98, 'N Seoul Tower', 'asia'],
  ['singapore', ['singapore', '新加坡'], 1.35, 103.82, 'Marina Bay Sands', 'asia'],
  ['beijing', ['beijing', '北京'], 39.9, 116.41, 'Temple of Heaven', 'asia'],
  ['osaka', ['osaka', '大阪'], 34.69, 135.5, 'Osaka Castle', 'asia'],
  ['dubai', ['dubai', 'دبي'], 25.2, 55.27, 'Burj Khalifa', 'asia'],
  ['bangkok', ['bangkok', 'กรุงเทพมหานคร'], 13.76, 100.5, 'Wat Arun', 'asia'],
  ['paris', ['paris'], 48.86, 2.35, 'Eiffel Tower', 'europe'],
  ['berlin', ['berlin'], 52.52, 13.4, 'Brandenburg Gate', 'europe'],
  ['rome', ['rome', 'roma'], 41.9, 12.5, 'Colosseum', 'europe'],
  ['barcelona', ['barcelona'], 41.39, 2.17, 'Sagrada Família', 'europe'],
  ['amsterdam', ['amsterdam'], 52.37, 4.9, 'Canal houses', 'europe'],
  ['vienna', ['vienna', 'wien'], 48.21, 16.37, 'St. Stephen’s Cathedral', 'europe'],
  ['sydney', ['sydney'], -33.87, 151.21, 'Sydney Opera House', 'world'],
  ['san-francisco', ['san francisco'], 37.77, -122.42, 'Golden Gate Bridge', 'world'],
  ['seattle', ['seattle'], 47.61, -122.33, 'Space Needle', 'world'],
  ['chicago', ['chicago'], 41.88, -87.63, 'Willis Tower', 'world'],
  [
    'washington',
    ['washington', 'washington dc', 'washington d.c.'],
    38.91,
    -77.04,
    'United States Capitol',
    'world',
  ],
  ['los-angeles', ['los angeles'], 34.05, -118.24, 'Hollywood Sign', 'world'],
];

export function skylineFor(place) {
  if (!Number.isFinite(place?.lat) || !Number.isFinite(place?.lon)) return null;
  const name = cityName(place).trim().toLowerCase();
  for (const [skyline, names, lat, lon, label, region] of destinations) {
    if (names.includes(name) && distance(place, { lat, lon }) < 15) {
      return { skyline, label, region, source: 'procedural' };
    }
  }
  return null;
}

export async function loadSkyline(model) {
  if (!model.region) return model;
  const module = await import('./' + model.region + '.js');
  return { ...model, build: module[model.region] };
}
