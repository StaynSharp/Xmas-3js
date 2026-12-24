const keys = {
  chongqing: 0,
  chengdu: 1,
  'ho-chi-minh-city': 4,
  mumbai: 6,
  'sao-paulo': 7,
  'mexico-city': 8,
  delhi: 10,
  harbin: 12,
  cairo: 14,
  nanjing: 18,
  hanoi: 23,
  lima: 24,
  hyderabad: 32,
  suzhou: 33,
  melbourne: 43,
  'saint-petersburg': 45,
  alexandria: 47,
  santiago: 49,
  'cape-town': 50,
  kolkata: 55,
  xiamen: 56,
  nairobi: 64,
  riyadh: 68,
  casablanca: 82,
  busan: 94,
  madrid: 95,
  changsha: 100,
  jaipur: 102,
  shenzhen: 104,
  hangzhou: 105,
  kyoto: 106,
  macau: 107,
  toronto: 108,
  istanbul: 109,
  athens: 130,
  prague: 131,
  munich: 132,
  lisbon: 133,
  auckland: 134,
  jakarta: 135,
};

const batches = [
  () => import('./collection-a.js'),
  () => import('./collection-b.js'),
  () => import('./collection-c.js'),
  () => import('./collection-d.js'),
  () => import('./collection-e.js'),
  () => import('./collection-f.js'),
];

export async function loadPromoted(name) {
  const key = keys[name];
  if (key == null) return null;
  const art = await batches[Math.floor(key / 26)]();
  return () => art.build(key);
}
