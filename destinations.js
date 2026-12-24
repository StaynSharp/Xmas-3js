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
  // APAC (7)
  ['manila', ['manila'], 14.6, 120.98, 'Rizal Monument', 'apac'],
  ['doha', ['doha'], 25.29, 51.53, 'Museum of Islamic Art', 'apac'],
  ['abu-dhabi', ['abu dhabi'], 24.45, 54.4, 'Sheikh Zayed Grand Mosque', 'apac'],
  ['penang', ['george town', 'penang'], 5.41, 100.34, 'Penang Bridge & Komtar', 'apac'],
  ['phuket', ['phuket'], 7.89, 98.4, 'Big Buddha & Old Town', 'apac'],
  ['brisbane', ['brisbane'], -27.47, 153.03, 'Story Bridge', 'apac'],
  ['christchurch', ['christchurch'], -43.53, 172.63, 'Cardboard Cathedral', 'apac'],
  // Europlus (8)
  ['zurich', ['zurich', 'zürich'], 47.37, 8.55, 'Grossmünster', 'europlus'],
  ['venice', ['venice', 'venezia'], 45.44, 12.33, 'St. Mark’s Campanile', 'europlus'],
  ['florence', ['florence', 'firenze'], 43.78, 11.25, 'Florence Cathedral', 'europlus'],
  ['milan', ['milan', 'milano'], 45.46, 9.19, 'Duomo di Milano', 'europlus'],
  ['brussels', ['brussels', 'bruxelles'], 50.85, 4.35, 'Atomium', 'europlus'],
  ['budapest', ['budapest'], 47.5, 19.04, 'Hungarian Parliament Building', 'europlus'],
  ['reykjavik', ['reykjavik', 'reykjavík'], 64.14, -21.9, 'Hallgrímskirkja', 'europlus'],
  ['geneva', ['geneva', 'genève'], 46.2, 6.15, 'Jet d’Eau', 'europlus'],
  // Nordics & British Isles (7)
  ['stockholm', ['stockholm'], 59.33, 18.07, 'Stockholm City Hall', 'nordics'],
  ['oslo', ['oslo'], 59.91, 10.75, 'Oslo Opera House', 'nordics'],
  ['copenhagen', ['copenhagen', 'københavn'], 55.68, 12.57, 'Nyhavn & Round Tower', 'nordics'],
  ['helsinki', ['helsinki'], 60.17, 24.94, 'Helsinki Cathedral', 'nordics'],
  ['dublin', ['dublin'], 53.33, -6.25, 'Samuel Beckett Bridge', 'nordics'],
  ['manchester', ['manchester'], 53.48, -2.24, 'Beetham Tower', 'nordics'],
  ['edinburgh', ['edinburgh'], 55.95, -3.2, 'Edinburgh Castle', 'nordics'],
  // Americas (8)
  ['vancouver', ['vancouver'], 49.25, -123.12, 'Canada Place', 'americas'],
  ['montreal', ['montreal', 'montréal'], 45.51, -73.59, 'Olympic Stadium Tower', 'americas'],
  ['boston', ['boston'], 42.36, -71.06, 'Zakim Bridge', 'americas'],
  ['miami', ['miami'], 25.77, -80.19, 'Freedom Tower', 'americas'],
  ['austin', ['austin'], 30.27, -97.74, 'Frost Bank Tower', 'americas'],
  ['buenos-aires', ['buenos aires'], -34.61, -58.38, 'Obelisco de Buenos Aires', 'americas'],
  ['honolulu', ['honolulu'], 21.31, -157.86, 'Aloha Tower & Diamond Head', 'americas'],
  ['las-vegas', ['las vegas'], 36.17, -115.14, 'The STRAT Tower', 'americas'],
  // Promoted from collection (40)
  ['shenzhen', ['shenzhen', '深圳'], 22.55, 114.07, 'Ping An Finance Centre', 'promoted'],
  ['hangzhou', ['hangzhou', '杭州'], 30.29, 120.16, 'Leifeng Pagoda', 'promoted'],
  ['kyoto', ['kyoto', '京都'], 35.02, 135.75, 'Yasaka Pagoda', 'promoted'],
  ['macau', ['macau', 'macao', '澳門', '澳门'], 22.2, 113.55, 'Macau Tower', 'promoted'],
  ['toronto', ['toronto'], 43.65, -79.38, 'CN Tower', 'promoted'],
  ['istanbul', ['istanbul'], 41.01, 28.95, 'Hagia Sophia', 'promoted'],
  ['athens', ['athens', 'athina'], 37.98, 23.73, 'Parthenon', 'promoted'],
  ['prague', ['prague', 'praha'], 50.09, 14.42, 'Old Town Bridge Tower', 'promoted'],
  ['munich', ['munich', 'münchen'], 48.14, 11.58, 'Frauenkirche', 'promoted'],
  ['lisbon', ['lisbon', 'lisboa'], 38.73, -9.15, 'Belém Tower', 'promoted'],
  ['auckland', ['auckland'], -36.85, 174.76, 'Sky Tower', 'promoted'],
  ['jakarta', ['jakarta'], -6.21, 106.85, 'National Monument (Monas)', 'promoted'],
  ['chengdu', ['chengdu', '成都'], 30.67, 104.07, 'Wuhouci Temple', 'promoted'],
  ['chongqing', ['chongqing', '重庆'], 29.56, 106.56, 'Hongya Cave (Hongyadong)', 'promoted'],
  ['harbin', ['harbin', '哈尔滨'], 45.75, 126.65, 'St. Sophia Cathedral', 'promoted'],
  ['nanjing', ['nanjing', '南京'], 32.06, 118.78, 'Dr. Sun Yat-sen Mausoleum', 'promoted'],
  ['suzhou', ['suzhou', '苏州'], 31.3, 120.6, 'Cold Mountain Temple', 'promoted'],
  ['xiamen', ['xiamen', '厦门'], 24.48, 118.08, 'Nanputuo Temple', 'promoted'],
  ['changsha', ['changsha', '长沙'], 28.2, 112.97, 'Dufu Pavilion', 'promoted'],
  ['mumbai', ['mumbai'], 19.07, 72.88, 'Gateway of India', 'promoted'],
  ['delhi', ['delhi', 'new delhi'], 28.65, 77.23, 'Red Fort', 'promoted'],
  ['hyderabad', ['hyderabad'], 17.38, 78.46, 'Charminar', 'promoted'],
  ['kolkata', ['kolkata', 'calcutta'], 22.56, 88.36, 'Howrah Bridge', 'promoted'],
  ['jaipur', ['jaipur'], 26.92, 75.79, 'Hawa Mahal', 'promoted'],
  ['cairo', ['cairo'], 30.06, 31.25, 'Egyptian Museum', 'promoted'],
  ['alexandria', ['alexandria'], 31.2, 29.92, 'Bibliotheca Alexandrina', 'promoted'],
  ['cape-town', ['cape town'], -33.93, 18.42, 'Castle of Good Hope', 'promoted'],
  ['nairobi', ['nairobi'], -1.28, 36.82, 'Kenyatta International Convention Centre', 'promoted'],
  ['melbourne', ['melbourne'], -37.81, 144.96, 'Eureka Tower', 'promoted'],
  ['ho-chi-minh-city', ['ho chi minh city', 'saigon'], 10.82, 106.63, 'Independence Palace', 'promoted'],
  ['hanoi', ['hanoi'], 21.02, 105.84, 'Temple of Literature', 'promoted'],
  ['busan', ['busan'], 35.1, 129.03, 'Gwangan Grand Bridge', 'promoted'],
  ['madrid', ['madrid'], 40.42, -3.7, 'Royal Palace of Madrid', 'promoted'],
  ['saint-petersburg', ['saint petersburg', 'st. petersburg'], 59.94, 30.31, 'Hermitage Museum', 'promoted'],
  ['mexico-city', ['mexico city'], 19.43, -99.13, 'Mexico City Metropolitan Cathedral', 'promoted'],
  ['sao-paulo', ['são paulo', 'sao paulo'], -23.55, -46.64, 'São Paulo Cathedral', 'promoted'],
  ['lima', ['lima'], -12.04, -77.03, 'Government Palace, Peru', 'promoted'],
  ['santiago', ['santiago'], -33.46, -70.65, 'La Moneda Palace', 'promoted'],
  ['riyadh', ['riyadh'], 24.69, 46.72, 'Kingdom Centre', 'promoted'],
  ['casablanca', ['casablanca'], 33.59, -7.61, 'King Hassan II Mosque', 'promoted'],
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
  if (model.region === 'promoted') {
    const { loadPromoted } = await import('./promoted.js');
    return { ...model, build: await loadPromoted(model.skyline) };
  }
  const module = await import('./' + model.region + '.js');
  return { ...model, build: module[model.region] };
}
