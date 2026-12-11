// Local weather for the yard. Pure data: no drawing here.
//
// Location: by default the city of the computer's time zone (no prompt, nothing
// precise is shared). Precise location is opt-in (Settings) and rounded to
// about 10 km. Results are cached so the weather service is asked at most
// every few hours.
import { CONFIG } from './config.js';

export const KINDS = ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'snow', 'storm'];
export const LABELS = {
  clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Foggy',
  drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorms',
};

const CACHE_KEY = 'ergopets.weather.v1';

/** MET Norway symbol_code (e.g. "lightrainshowers_day") -> one of KINDS. */
export function kindFromMet(code = '') {
  const c = code.replace(/_(day|night|polartwilight)$/, '');
  if (c.includes('thunder')) return 'storm';
  if (c.includes('snow') || c.includes('sleet')) return 'snow';
  if (c.startsWith('light') && c.includes('rain')) return 'drizzle';
  if (c.includes('rain')) return 'rain';
  if (c === 'fog') return 'fog';
  if (c === 'cloudy') return 'cloudy';
  if (c === 'partlycloudy' || c === 'fair') return 'partly';
  if (c === 'clearsky') return 'clear';
  return 'cloudy';
}

/** WMO weather code (Open-Meteo) -> one of KINDS. */
export function kindFromWmo(n) {
  if (n === 0) return 'clear';
  if (n === 1 || n === 2) return 'partly';
  if (n === 3) return 'cloudy';
  if (n === 45 || n === 48) return 'fog';
  if (n >= 51 && n <= 57) return 'drizzle';
  if ((n >= 61 && n <= 67) || (n >= 80 && n <= 82)) return 'rain';
  if ((n >= 71 && n <= 77) || n === 85 || n === 86) return 'snow';
  if (n >= 95) return 'storm';
  return 'cloudy';
}

export function parseMet(json, now = new Date()) {
  const ts = json?.properties?.timeseries || [];
  if (!ts.length) throw new Error('no forecast');
  const first = ts[0].data;
  const code = first.next_1_hours?.summary?.symbol_code || first.next_6_hours?.summary?.symbol_code || '';
  const sameDay = ts.filter((t) => new Date(t.time).toDateString() === now.toDateString());
  const temps = (sameDay.length ? sameDay : ts.slice(0, 24)).map((t) => t.data.instant.details.air_temperature);
  const mm = first.next_6_hours?.details?.precipitation_amount;
  return {
    kind: kindFromMet(code), temp: first.instant.details.air_temperature,
    high: Math.max(...temps), low: Math.min(...temps), rainChance: null, rainMm: mm ?? null,
    source: 'MET Norway', sourceUrl: 'https://api.met.no/',
  };
}

export function parseOpenMeteo(json) {
  const c = json.current, d = json.daily;
  return {
    kind: kindFromWmo(c.weather_code), temp: c.temperature_2m,
    high: d.temperature_2m_max[0], low: d.temperature_2m_min[0],
    rainChance: d.precipitation_probability_max?.[0] ?? null, rainMm: null,
    source: 'Open-Meteo', sourceUrl: 'https://open-meteo.com/',
  };
}

/** Where to ask about: the time-zone city, or (opt-in) the device's position. */
export async function locate({ precise = false, tzPlaces, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone } = {}) {
  if (precise && globalThis.navigator?.geolocation) {
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 3600000 }));
      return { lat: round1(pos.coords.latitude), lon: round1(pos.coords.longitude), place: 'Your area', approx: false };
    } catch { /* fall back to the time zone */ }
  }
  const p = tzPlaces?.[timeZone];
  return p ? { lat: p[0], lon: p[1], place: p[2], approx: true } : null;
}

/** Returns today's weather or null. Never throws. */
export async function getWeather({ enabled, precise, tzPlaces, provider = CONFIG.weather.provider, relayUrl = CONFIG.weather.relayUrl,
  storage = safeStorage(), fetchFn = globalThis.fetch, now = new Date(), override = null } = {}) {
  if (override) return fake(override);
  if (!enabled || provider === 'none') return null;
  const loc = await locate({ precise, tzPlaces });
  if (!loc) return null;
  const key = `${provider}|${loc.lat}|${loc.lon}`;
  try {
    const cached = JSON.parse(storage?.getItem(CACHE_KEY) || 'null');
    if (cached && cached.key === key && now - cached.at < CONFIG.weather.cacheMs) return cached.data;
  } catch { /* ignore a bad cache */ }
  try {
    let data;
    if (provider === 'met-relay') {
      if (!relayUrl) return null;
      const r = await fetchFn(`${relayUrl.replace(/\/$/, '')}/forecast?lat=${loc.lat}&lon=${loc.lon}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      data = parseMet(await r.json(), now);
    } else if (provider === 'open-meteo') {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`;
      const r = await fetchFn(u);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      data = parseOpenMeteo(await r.json());
    } else return null;
    data = { ...data, place: loc.place, approx: loc.approx, at: now.getTime() };
    storage?.setItem(CACHE_KEY, JSON.stringify({ key, at: now.getTime(), data }));
    return data;
  } catch {
    return null;
  }
}

/** Preview weather without any network (?weather=rain in the URL, and tests). */
export function fake(kind) {
  const k = KINDS.includes(kind) ? kind : 'partly';
  return { kind: k, temp: k === 'snow' ? -1 : 22, high: k === 'snow' ? 2 : 26, low: k === 'snow' ? -4 : 17,
    rainChance: ['rain', 'drizzle', 'storm'].includes(k) ? 80 : 10, rainMm: null,
    place: 'Preview', approx: true, source: 'Preview (no live data)', sourceUrl: '', at: Date.now() };
}

export function useFahrenheit(locale = globalThis.navigator?.language || 'en-AU') {
  return /-(US|LR|MM)\b/i.test(locale);
}

export function formatTemp(c, fahrenheit) {
  return fahrenheit ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`;
}

function round1(v) { return Math.round(v * 10) / 10; }
function safeStorage() { try { return globalThis.localStorage; } catch { return null; } }
