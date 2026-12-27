// Where each bottle's grapes grow, for the "See it on Google Earth" links under the globe. Keyed by the tasting
// note's slug. `exact` is true only when the spot is a vineyard named as a source for that wine; otherwise it's a
// vineyard close by in the same area, because the producer doesn't publish which one. Researched December 2026 from
// producer and importer pages, appellation maps, and OpenStreetMap, then checked on satellite images.
// Regions come from the bottles themselves, so a stand-in vineyard is always in the region the note names.

export type Vineyard = {
  /** What the spot is, as shown on the page. */
  name: string
  lat: number
  lon: number
  /** The wine's own vineyard (true), or one nearby that stands in for it (false). */
  exact: boolean
  /** What grows there, when it isn't grapes (a rice wine's rice fields). */
  crop?: 'rice'
}

export const VINEYARDS: Record<string, Vineyard> = {
  'melascone-2023': { name: 'Cascina Cottignano, Masserano', lat: 45.5773, lon: 8.2302, exact: true },
  'negretti-barolo-2021': { name: 'Bricco Ambrogio, Roddi (one of its three vineyards)', lat: 44.6617, lon: 7.9656, exact: true },
  'hermann-j-wiemer-late-harvest-riesling-2023': { name: 'The HJW Vineyard, Seneca Lake (one of its three vineyards)', lat: 42.57098, lon: -76.92955, exact: true },
  'rukatac-bura-2025': { name: 'Inland Pelješac, by Potomje', lat: 42.948, lon: 17.33598, exact: false },
  'andrias-gvino-2023': { name: 'Khashmi, Kakheti', lat: 41.7535, lon: 45.18416, exact: false },
  'selbach-incline-2024': { name: 'Zeltinger Schlossberg, Mosel', lat: 49.95174, lon: 7.02651, exact: false },
  'tobin-james-radiance-chardonnay-2023': { name: 'Bien Nacido Vineyards, Santa Maria Valley', lat: 34.90801, lon: -120.295669, exact: false },
  'song-cai-tung-toe-sparkling-rice-wine-rose-nv': { name: 'the Mường Thanh valley, Điện Biên', lat: 21.355, lon: 103.015, exact: false, crop: 'rice' },
  'shofang-2025': { name: 'Fengjiashan, Qinhuangdao', lat: 39.80109, lon: 119.10965, exact: false },
  'tobin-james-silver-reserve-2021': { name: 'Tobin James estate, Paso Robles', lat: 35.65314, lon: -120.53023, exact: false },
  'frisk-prickly-riesling-2026': { name: 'Alpine Valleys, Victoria', lat: -36.52174, lon: 146.68349, exact: false },
  'starborough-2025': { name: 'Awatere Valley, Marlborough', lat: -41.6802, lon: 174.06224, exact: false },
  'dole-2021': { name: "Mont d'Orge, Sion", lat: 46.22917, lon: 7.34121, exact: false },
}

/** Google Earth's 3D view, looking down at the spot at an angle so the slopes show. */
export const googleEarthUrl = ({ lat, lon }: Vineyard) => `https://earth.google.com/web/@${lat},${lon},0a,1800d,35y,0h,60t,0r`
