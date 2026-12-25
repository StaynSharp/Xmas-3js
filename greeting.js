export const LAPLAND = { label: 'Rovaniemi, Finnish Lapland', lat: 66.5039, lon: 25.7294 };
const cityRows = [
  ['Pisa, Italy',43.72,10.4],['Giza, Egypt',30.01,31.21],['Agra, India',27.18,78.01],['Rio de Janeiro, Brazil',-22.91,-43.18],
  ['Shanghai, China',31.23,121.47],['Beijing, China',39.90,116.41],['Shenzhen, China',22.54,114.06],
  ['Guangzhou, China',23.13,113.26],['Hangzhou, China',30.27,120.16],['Chengdu, China',30.57,104.07],
  ['Hong Kong',22.32,114.17],['Taipei, China',25.03,121.57],['Tokyo, Japan',35.68,139.69],
  ['Osaka, Japan',34.69,135.50],['Seoul, South Korea',37.57,126.98],['Singapore',1.35,103.82],
  ['Bangkok, Thailand',13.76,100.50],['Kuala Lumpur, Malaysia',3.14,101.69],['Manila, Philippines',14.60,120.98],
  ['Jakarta, Indonesia',-6.21,106.85],['Delhi, India',28.61,77.21],['Mumbai, India',19.08,72.88],
  ['Dubai, UAE',25.20,55.27],['London, UK',51.51,-0.13],['Manchester, UK',53.48,-2.24],
  ['Dublin, Ireland',53.35,-6.26],['Paris, France',48.86,2.35],['Amsterdam, Netherlands',52.37,4.90],
  ['Berlin, Germany',52.52,13.40],['Munich, Germany',48.14,11.58],['Zurich, Switzerland',47.38,8.54],
  ['Vienna, Austria',48.21,16.37],['Rome, Italy',41.90,12.50],['Madrid, Spain',40.42,-3.70],
  ['Barcelona, Spain',41.39,2.17],['Lisbon, Portugal',38.72,-9.14],['Stockholm, Sweden',59.33,18.07],
  ['Oslo, Norway',59.91,10.75],['Copenhagen, Denmark',55.68,12.57],['Helsinki, Finland',60.17,24.94],
  ['New York, USA',40.71,-74.01],['Boston, USA',42.36,-71.06],['Washington, DC, USA',38.91,-77.04],
  ['Chicago, USA',41.88,-87.63],['Seattle, USA',47.61,-122.33],['San Francisco, USA',37.77,-122.42],
  ['Los Angeles, USA',34.05,-118.24],['Austin, USA',30.27,-97.74],['Miami, USA',25.76,-80.19],
  ['Vancouver, Canada',49.28,-123.12],['Toronto, Canada',43.65,-79.38],['Montreal, Canada',45.50,-73.57],
  ['Mexico City, Mexico',19.43,-99.13],['São Paulo, Brazil',-23.55,-46.63],['Buenos Aires, Argentina',-34.60,-58.38],
  ['Sydney, Australia',-33.87,151.21],['Melbourne, Australia',-37.81,144.96],['Auckland, New Zealand',-36.85,174.76],
  ['Cape Town, South Africa',-33.92,18.42], ['Nairobi, Kenya',-1.29,36.82],
  ['Doha, Qatar',25.29,51.53],['Abu Dhabi, UAE',24.45,54.40],['George Town, Penang, Malaysia',5.41,100.34],
  ['Phuket, Thailand',7.89,98.40],['Brisbane, Australia',-27.47,153.03],['Christchurch, New Zealand',-43.53,172.63],
  ['Venice, Italy',45.44,12.33],['Florence, Italy',43.78,11.25],['Milan, Italy',45.46,9.19],
  ['Brussels, Belgium',50.85,4.35],['Budapest, Hungary',47.50,19.04],['Reykjavik, Iceland',64.14,-21.90],
  ['Geneva, Switzerland',46.20,6.15],['Edinburgh, UK',55.95,-3.20],['Honolulu, USA',21.31,-157.86],
  ['Las Vegas, USA',36.17,-115.14],['Kyoto, Japan',35.02,135.75],['Macau, China',22.20,113.55],
  ['Istanbul, Türkiye',41.01,28.95],['Athens, Greece',37.98,23.73],['Prague, Czechia',50.09,14.42],
  ['Chongqing, China',29.56,106.56],['Harbin, China',45.75,126.65],['Nanjing, China',32.06,118.78],
  ['Suzhou, China',31.30,120.60],['Xiamen, China',24.48,118.08],['Changsha, China',28.20,112.97],
  ['Hyderabad, India',17.38,78.46],['Kolkata, India',22.56,88.36],['Jaipur, India',26.92,75.79],
  ['Cairo, Egypt',30.06,31.25],['Alexandria, Egypt',31.20,29.92],['Ho Chi Minh City, Vietnam',10.82,106.63],
  ['Hanoi, Vietnam',21.02,105.84],['Busan, South Korea',35.10,129.03],['Saint Petersburg, Russia',59.94,30.31],
  ['Lima, Peru',-12.04,-77.03],['Santiago, Chile',-33.46,-70.65],['Riyadh, Saudi Arabia',24.69,46.72],
  ['Casablanca, Morocco',33.59,-7.61]
];
export const cities = [LAPLAND, ...cityRows.map(([label,lat,lon]) => ({label,lat,lon}))];
export const cityName = place => place?.label.split(',')[0] || '';
export const findCities = query => cities.filter(city => normalize(city.label).includes(normalize(query))).slice(0, 5);
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
export const exactCity = text => cities.find(city => normalize(city.label) === normalize(text)) ||
  cities.find(city => normalize(cityName(city)) === normalize(text));

export function distance(from, to) {
  if (![from?.lat, from?.lon, to?.lat, to?.lon].every(Number.isFinite)) return null;
  const rad = Math.PI / 180;
  const h = Math.sin((to.lat - from.lat) * rad / 2) ** 2
    + Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin((to.lon - from.lon) * rad / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function cleanPlace(place) {
  if (typeof place?.label !== 'string' || !place.label.trim() || place.label.length > 80) return null;
  const result = { label: place.label.trim() };
  if (Number.isFinite(place.lat) && Math.abs(place.lat) <= 90 &&
      Number.isFinite(place.lon) && Math.abs(place.lon) <= 180) {
    result.lat = place.lat;
    result.lon = place.lon;
    if (Number.isSafeInteger(place.id) && place.id > 0) result.id = place.id;
  }
  return result;
}

export const landmarkId = value => typeof value === 'string' && /^osm\/-?\d{1,7}\/-?\d{1,7}$/.test(value) ? value : undefined;

function shareAddress(base) {
  const url = new URL(base);
  url.search = url.searchParams.get('lang') === 'zh' ? '?lang=zh' : '?lang=en';
  return url;
}

export function makeLink(card, base = location.href) {
  const url = shareAddress(base);
  const json = JSON.stringify({...normalizeCard(card),id:crypto.randomUUID?.() || undefined});
  const escaped = encodeURIComponent(json);
  url.hash = escaped.length + 6 <= 8000
    ? 'gift=' + escaped
    : 'gift64=' + base64Url(new TextEncoder().encode(json));
  return url.href;
}

export function readLink(hash) {
  const compact = hash.startsWith('#gift64=');
  if (!compact && !hash.startsWith('#gift=')) return null;
  if (hash.length > 16000) throw giftError('invalid');
  let card;
  try {
    const json = compact
      ? new TextDecoder('utf-8',{fatal:true}).decode(decodeBase64Url(hash.slice(8)))
      : decodeURIComponent(hash.slice(6));
    card = JSON.parse(json);
  }
  catch { throw giftError('invalid'); }
  return normalizeCard(card);
}

// Apply the URL size limit only to inline cards, never to decrypted payloads.
export function normalizeCard(card) {
  if (card?.v !== 1 || typeof card.to !== 'string' || !card.to.trim() || card.to.length > 48 ||
      typeof card.note !== 'string' || !card.note.trim() || card.note.length > 500) throw giftError('invalid');
  const ink = Array.isArray(card.ink) ? card.ink.slice(0, 8).filter(stroke =>
    Array.isArray(stroke) && stroke.length > 0 && stroke.length <= 108 && stroke.length % 2 === 0 &&
    stroke.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) : [];
  return {
    ...(['star','heart','infinity','tree','initial','snowflake','none'].includes(card.shape)?{shape:card.shape}:{}),
    v:1, to: card.to.trim(), note: card.note.trim(), ink,
    from: cleanPlace(card.from) || LAPLAND, destination: cleanPlace(card.destination),
    ...(card.personalOrigin === true && cleanPlace(card.from)?.lat !== undefined ? {personalOrigin:true} : {}),
    route: typeof card.route === 'string' && card.route.length <= 780 ? card.route : '',
    ...(typeof card.turns === 'string' && /^[A-Za-y]{49}$/.test(card.turns) ? {turns:card.turns} : {}),
    landmark: landmarkId(card.landmark),
    bank: ['wide', 'smooth', 'quick'].includes(card.bank) ? card.bank : 'smooth'
  };
}


function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

function decodeBase64Url(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) throw giftError('invalid');
  const binary = atob(value.replaceAll('-','+').replaceAll('_','/'));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function giftError(code, retryAfter = 0) {
  return Object.assign(new Error('Greeting error: ' + code), {code, retryAfter});
}

// Cover the response body too. Never silently retry a POST, which may have
// already reserved storage even when the connection failed.
async function giftRequest(path, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(path, {...options, signal:controller.signal});
    if (!response.ok) {
      if (response.status === 429) throw giftError('rate-limit', Number(response.headers.get('Retry-After')) || 0);
      if (response.status === 404) throw giftError('not-found');
      throw giftError(response.status >= 500 ? 'unavailable' : 'invalid');
    }
    return await response.json();
  } catch (error) {
    if (controller.signal.aborted) throw giftError('timeout');
    if (typeof error?.code === 'string' && 'retryAfter' in error) throw error;
    throw giftError(error instanceof SyntaxError ? 'invalid' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export async function makeShortLink(card, base = location.href) {
  // Validate the same card structure accepted by the existing long link reader.
  const normalized = normalizeCard(card);
  const shareLang = (card?.lang === 'zh' || (!card?.lang && new URL(base).searchParams.get('lang') === 'zh')) ? 'zh' : 'en';
  const result = await giftRequest('/api/gifts', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({v:2,card:normalized,lang:shareLang})
  });
  const id = result?.id;
  if (!/^[A-Za-z0-9]{10}$/.test(id)) throw giftError('invalid');
  return new URL('/g/' + id, base).href;
}

export async function readShortLink(url = location.href) {
  const address = new URL(url);
  const pathMatch = /^\/g\/([A-Za-z0-9]{10})$/.exec(address.pathname);
  if (pathMatch) {
    const payload = await giftRequest('/api/gifts/' + pathMatch[1], {cache:'no-store'});
    if (payload?.v !== 2 || !payload.card) throw giftError('invalid');
    const normalized = normalizeCard(payload.card);
    const cardLang = payload.card.lang === 'zh' || payload.card.lang === 'en' ? {lang:payload.card.lang} : {};
    return {...normalized, ...cardLang};
  }
  const id = address.searchParams.get('g');
  if (id === null) return null;
  if (!address.hash.startsWith('#k=') || address.hash.length === 3) throw giftError('missing-key');
  const keyText = address.hash.slice(3);
  if (!/^[A-Za-z0-9_-]{22}$/.test(id) || !/^[A-Za-z0-9_-]{43}$/.test(keyText)) {
    throw giftError('invalid');
  }
  const payload = await giftRequest('/api/gifts/' + id, {cache:'no-store'});
  if (payload?.v !== 1 || typeof payload.iv !== 'string' || typeof payload.data !== 'string' ||
      payload.iv.length !== 16 || payload.data.length > 24000) throw giftError('invalid');
  if (!crypto.subtle) throw giftError('unavailable');
  try {
    const key = await crypto.subtle.importKey('raw',decodeBase64Url(keyText),{name:'AES-GCM'},false,['decrypt']);
    const plaintext = await crypto.subtle.decrypt({name:'AES-GCM',iv:decodeBase64Url(payload.iv)},key,decodeBase64Url(payload.data));
    return normalizeCard(JSON.parse(new TextDecoder().decode(plaintext)));
  } catch {
    throw giftError('invalid');
  }
}

export function inkPath(ink, width, height) {
  return ink.map(stroke => {
    const points = [];
    for (let i = 0; i < stroke.length; i += 2) points.push(
      (stroke[i] / 255 * width).toFixed(1) + ',' + (stroke[i+1] / 255 * height).toFixed(1));
    if (points.length === 1) points.push(points[0]);
    return 'M' + points.join('L');
  }).join(' ');
}
