import test from 'node:test';
import assert from 'node:assert/strict';
import { kindFromMet, kindFromWmo, parseMet, parseOpenMeteo, locate, getWeather, formatTemp, useFahrenheit } from '../../src/pane/weather.js';

const TZ = { 'Australia/Sydney': [-33.9, 151.2, 'Sydney'] };
const met = (code, temps = [20, 25, 18]) => ({
  properties: { timeseries: temps.map((t, i) => ({
    time: new Date(2026, 11, 11, 9 + i).toISOString(),
    data: { instant: { details: { air_temperature: t } }, next_1_hours: { summary: { symbol_code: code } }, next_6_hours: { details: { precipitation_amount: 1.2 } } },
  })) },
});
function memStore() { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; }

test('MET symbol codes map to yard weather', () => {
  assert.equal(kindFromMet('clearsky_day'), 'clear');
  assert.equal(kindFromMet('fair_night'), 'partly');
  assert.equal(kindFromMet('partlycloudy_day'), 'partly');
  assert.equal(kindFromMet('cloudy'), 'cloudy');
  assert.equal(kindFromMet('fog'), 'fog');
  assert.equal(kindFromMet('lightrainshowers_day'), 'drizzle');
  assert.equal(kindFromMet('heavyrain'), 'rain');
  assert.equal(kindFromMet('sleetshowers_night'), 'snow');
  assert.equal(kindFromMet('rainandthunder'), 'storm');
});

test('WMO codes map to yard weather', () => {
  assert.deepEqual([0, 2, 3, 45, 53, 63, 81, 73, 95].map(kindFromWmo), ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'rain', 'snow', 'storm']);
});

test('parsers produce today\'s summary', () => {
  const m = parseMet(met('partlycloudy_day'), new Date(2026, 11, 11, 9));
  assert.deepEqual([m.kind, m.temp, m.high, m.low, m.rainMm], ['partly', 20, 25, 18, 1.2]);
  const o = parseOpenMeteo({ current: { temperature_2m: 21.4, weather_code: 61 }, daily: { temperature_2m_max: [24], temperature_2m_min: [15], precipitation_probability_max: [70] } });
  assert.deepEqual([o.kind, o.temp, o.high, o.low, o.rainChance], ['rain', 21.4, 24, 15, 70]);
});

test('location defaults to the time-zone city, with no prompt', async () => {
  assert.deepEqual(await locate({ tzPlaces: TZ, timeZone: 'Australia/Sydney' }), { lat: -33.9, lon: 151.2, place: 'Sydney', approx: true });
  assert.equal(await locate({ tzPlaces: TZ, timeZone: 'Nowhere/Land' }), null);
});

test('no provider or weather switched off: no requests at all', async () => {
  let calls = 0;
  const fetchFn = async () => { calls++; };
  assert.equal(await getWeather({ enabled: true, provider: 'none', tzPlaces: TZ, fetchFn }), null);
  assert.equal(await getWeather({ enabled: false, provider: 'open-meteo', tzPlaces: TZ, fetchFn }), null);
  assert.equal(calls, 0);
});

test('relay is asked with rounded coordinates, and the answer is cached for hours', async () => {
  const urls = [];
  const fetchFn = async (u) => { urls.push(u); return { ok: true, json: async () => met('rain') }; };
  const storage = memStore();
  const now = new Date(2026, 11, 11, 9);
  const opts = { enabled: true, provider: 'met-relay', relayUrl: 'https://relay.test/', tzPlaces: TZ, fetchFn, storage, now };
  const w = await getWeather(opts);
  assert.equal(w.kind, 'rain');
  assert.equal(w.place, 'Sydney');
  assert.equal(urls[0], 'https://relay.test/forecast?lat=-33.9&lon=151.2');
  await getWeather({ ...opts, now: new Date(now.getTime() + 60 * 60 * 1000) });
  assert.equal(urls.length, 1, 'served from cache an hour later');
  await getWeather({ ...opts, now: new Date(now.getTime() + 4 * 60 * 60 * 1000) });
  assert.equal(urls.length, 2, 'refreshed after the cache expires');
});

test('network trouble never breaks the yard', async () => {
  const fetchFn = async () => { throw new Error('offline'); };
  assert.equal(await getWeather({ enabled: true, provider: 'open-meteo', tzPlaces: TZ, fetchFn, storage: memStore() }), null);
  const bad = async () => ({ ok: false, status: 503 });
  assert.equal(await getWeather({ enabled: true, provider: 'open-meteo', tzPlaces: TZ, fetchFn: bad, storage: memStore() }), null);
});

test('temperature units follow the locale', () => {
  assert.equal(formatTemp(21.6, false), '22°C');
  assert.equal(formatTemp(0, true), '32°F');
  assert.equal(useFahrenheit('en-US'), true);
  assert.equal(useFahrenheit('en-AU'), false);
});
