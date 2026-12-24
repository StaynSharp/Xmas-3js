import { recordEvent, readMap } from './measurement.js';
import { onRequestGet } from './functions/api/location.js';
import { getCities } from './functions/api/cities.js';
import { onRequestGet as getLandmark } from './functions/api/landmark.js';
import { gifts, GiftStore } from './functions/api/gifts.js';

export { GiftStore };

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/event/')) return recordEvent(request,env);
    if (url.pathname === '/api/map' && request.method === 'GET') return readMap(env);
    // Encrypted short links store ciphertext only; the decryption key stays in #k=.
    if (url.pathname === '/api/gifts' || url.pathname.startsWith('/api/gifts/')) {
      if (request.method !== 'GET' && request.method !== 'POST') {
        return new Response(null,{status:405,headers:{Allow:'GET, POST'}});
      }
      return gifts(request,env);
    }
    if (request.method === 'GET') {
      if (url.pathname === '/api/location') return onRequestGet({request});
      if (url.pathname === '/api/cities') return getCities(request,env.ASSETS);
      if (url.pathname === '/api/landmark') return getLandmark({request,waitUntil:ctx.waitUntil.bind(ctx)});
    }
    return env.ASSETS.fetch(request);
  }
};
