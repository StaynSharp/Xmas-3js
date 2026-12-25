// GeoNames cities500 (CC BY 4.0) population and settlement positions, projected into
// nine west-to-east bands. Natural Earth 1:50m proximity is deliberately approximate.
// These are artistic density cues, not heights, building outlines or street maps.
import {distance} from './greeting.js';

const shards = new Map();
export function recipeShard({lat,lon}) {
  return ((Math.floor(lat)*31+Math.floor(lon)) & 127).toString(16).padStart(2,'0');
}

async function shard(key) {
  if (!shards.has(key)) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;
    const pending = fetch(new URL('./recipe-data/'+key+'.json', import.meta.url), controller ? {signal:controller.signal} : undefined)
      .then(response => response.ok ? response.json() : null)
      .catch(() => null)
      .finally(() => { if (timer) clearTimeout(timer); });
    shards.set(key,pending);
    if (shards.size > 8) shards.delete(shards.keys().next().value);
    pending.then(rows => { if (!rows && shards.get(key)===pending) shards.delete(key); });
  }
  return shards.get(key);
}

export function decodeRecipe(row, exact = true) {
  if (!Array.isArray(row)) return null;
  const [id,lat,lon,population,coastKm,bands] = row;
  if (!Number.isSafeInteger(id) || !Number.isFinite(lat) || !Number.isFinite(lon) ||
      !Number.isSafeInteger(population) || population<0 || !Number.isSafeInteger(coastKm) ||
      coastKm<0 || typeof bands!=='string' || !/^[0-9a-f]{9}$/.test(bands)) return null;
  const profile = [...bands].map(n=>parseInt(n,16)/15);
  const density = Math.min(1,Math.max(0,(Math.log10(population+1)-2.7)/4.3)*.75+
    profile.reduce((a,b)=>a+b,0)/36);
  return {seed:Math.imul(id,2654435761)>>>0,density,profile,coastal:coastKm<=10,coastKm,
    population,confidence:exact && population>0 ? 'local':'regional',source:'GeoNames + Natural Earth'};
}

export async function cityRecipe(place) {
  if (!Number.isFinite(place?.lat) || Math.abs(place.lat)>90 ||
      !Number.isFinite(place.lon) || Math.abs(place.lon)>180) return null;
  const rows = await shard(recipeShard(place));
  if (!Array.isArray(rows)) return null;
  if (place.id) {
    const exact = decodeRecipe(rows.find(r=>r[0]===place.id &&
      Math.abs(place.lat-r[1])<.05 && Math.abs(place.lon-r[2])<.05));
    if (exact) return exact;
  }
  // Older cards and built-in presets lack IDs. Use local surroundings only.
  let best, radius=15;
  for (const row of rows) {
    const km = distance(place,{lat:row[1],lon:row[2]});
    if (km<radius) { best=row; radius=km; }
  }
  return decodeRecipe(best,false);
}
