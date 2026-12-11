// ErgoPets weather relay (Cloudflare Worker).
// Deployed 11 Dec 2026 to https://ergopets-weather.d-moriarty.workers.dev (Daniel's Cloudflare
// account, free tier) via the dashboard editor, as an equivalent one-line version of this file.
//
// Why: MET Norway's API requires every request to identify the app in the
// User-Agent header, which a pane running inside Excel cannot set. This relay
// adds it, rounds coordinates to ~10 km, and caches for 3 hours as MET asks.
// It stores nothing and logs nothing beyond what Cloudflare keeps by default.
//
// GET /forecast?lat=-33.9&lon=151.2  ->  MET Locationforecast 2.0 "compact" JSON
const UA = 'ErgoPets/0.1 https://github.com/DanMoriarty/ergopets';
const TTL = 3 * 60 * 60; // seconds

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (url.pathname !== '/forecast' || request.method !== 'GET') return new Response('Not found', { status: 404, headers: cors });
    const lat = Number(url.searchParams.get('lat'));
    const lon = Number(url.searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return new Response('Bad coordinates', { status: 400, headers: cors });
    }
    const r1 = (v) => Math.round(v * 10) / 10;
    const upstream = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${r1(lat)}&lon=${r1(lon)}`;
    const cache = caches.default;
    const key = new Request(upstream);
    let res = await cache.match(key);
    if (!res) {
      const met = await fetch(upstream, { headers: { 'User-Agent': UA } });
      if (!met.ok) return new Response(`Upstream ${met.status}`, { status: 502, headers: cors });
      res = new Response(met.body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${TTL}` } });
      ctx.waitUntil(cache.put(key, res.clone()));
    }
    const out = new Response(res.body, res);
    Object.entries(cors).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  },
};
