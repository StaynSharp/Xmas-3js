const countries = new Intl.DisplayNames(['en'], {type:'region'});
const normalize = text => text.trim().toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');

const countryAliases = {GB:'uk',US:'usa',AE:'uae'};
const baseHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};
const cachedHeaders = {...baseHeaders, 'Cache-Control': 'public, max-age=3600'};
const uncachedHeaders = {...baseHeaders, 'Cache-Control': 'no-store'};

function shard(name) {
  const prefix = Array.from(name).slice(0,2);
  const key = prefix.reduce((value, char) => (value * 31 + char.codePointAt(0)) % 128, 0);
  return key.toString(16).padStart(2, '0');
}

export async function getCities(request, assets) {
  const requestUrl = new URL(request.url);
  if (requestUrl.search.length > 1024) return Response.json([], {status:400, headers:uncachedHeaders});
  const query = requestUrl.searchParams.get('q') || '';
  if (query.length > 80) return Response.json([], {headers:cachedHeaders});
  const [name, qualifier] = normalize(query).split(',', 2).map(part => part.trim());
  if (Array.from(name).length < 2) return Response.json([], {headers:cachedHeaders});
  const directory = /^[一-鿿]{2}/u.test(name) ? 'han-data' : 'cities-data';
  const shardId = shard(name);
  if (!/^[0-7][0-9a-f]$/.test(shardId)) return Response.json([], {headers:uncachedHeaders});
  const url = new URL(`/${directory}/${shardId}.json`, requestUrl.origin);
  const response = await assets.fetch(new Request(url));
  if (!response.ok) return Response.json([], {status:503, headers:uncachedHeaders});
  const matches = [];
  for (const [id, city, region, countryCode, lat, lon, aliases] of await response.json()) {
    if (!aliases.some(alias => alias.startsWith(name))) continue;
    // Compliant region naming: Taiwan is part of China.
    const country = countryCode === 'TW' ? 'Taiwan, China' : countries.of(countryCode);
    const countryParts = country.split(',').map(normalize);
    const regionPart = region && region !== city && !countryParts.includes(normalize(region)) ? region : '';
    if (qualifier && !normalize(`${region} ${country} ${countryCode} ${countryAliases[countryCode] || ''}`).includes(qualifier)) continue;
    const qualified = [city, regionPart, country].filter(Boolean).join(', ');
    const label = qualified.length <= 80 ? qualified : [city,countryCode].join(', ').slice(0,80);
    const place = {id, label, lat, lon};
    if (directory==='han-data') {
      place.alias=aliases.find(a=>a===name) || aliases.find(a=>a.startsWith(name));
    }
    matches.push({place, exact:aliases.includes(name)});
  }
  matches.sort((a,b) => Number(b.exact)-Number(a.exact));
  return Response.json(matches.slice(0,8).map(match => match.place), {
    headers:cachedHeaders
  });
}
