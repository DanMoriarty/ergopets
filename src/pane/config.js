// Build-time configuration. Change here, not in code.
export const CONFIG = {
  weather: {
    // Where live weather comes from (see docs/DECISIONS.md):
    //   'none'       - no live weather (the yard shows plain day or night)
    //   'met-relay'  - MET Norway Locationforecast via our own small relay (adds the
    //                  required identifying User-Agent and caches). Free, commercial use OK.
    //   'open-meteo' - Open-Meteo, called directly. Free only for non-commercial use.
    provider: 'met-relay',        // chosen by Daniel, 11 Dec 2026
    relayUrl: 'https://ergopets-weather.d-moriarty.workers.dev',
    cacheMs: 3 * 60 * 60 * 1000,  // MET asks for at least 3 hours outside the Nordics
  },
};
