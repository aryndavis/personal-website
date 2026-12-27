// The climate near each vineyard, from the official averages of the closest weather station that publishes them.
// Kept in the station's own units (°C and mm, as published) so each number can be checked against its source; the
// page shows °F and inches. Looked up December 2026. Monthly means marked (max+min)/2 were averaged from published
// highs and lows.

const WMO = 'https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/6.6/data/0-data'
const NOAA = 'https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/access'

export type StationClimate = {
  station: string
  /** How far the station is from the vineyard, in kilometers. */
  distanceKm: number
  /** The years the averages cover, as the source gives them. */
  period: string
  /** Average temperature for each month, January to December, in °C. */
  monthlyC: number[]
  /** Average rain and snow (as water) in a year, in mm, or null when the station doesn't publish a yearly total. */
  rainMm: number | null
  source: string
  /** For a crop that grows all year (Điện Biên's rice, two crops a year), average every month, not a grape season. */
  allYear?: boolean
}

export const CLIMATE: Record<string, StationClimate> = {
  'melascone-2023': {
    station: 'Novara Cameri',
    distanceKm: 34,
    period: '1991 to 2020',
    monthlyC: [2.2, 3.9, 8.4, 12.2, 16.8, 21.1, 23.2, 22.9, 18.4, 13.1, 7.4, 2.8],
    rainMm: null, // July is missing from the published normals, so there's no yearly total.
    source: `${WMO}/Region-6-WMO-Normals-9120/Italy/CSV/Novara_Cameri_16064.csv`,
  },
  'negretti-barolo-2021': {
    station: 'Bra',
    distanceKm: 9.4,
    period: '1961 to 1990',
    monthlyC: [1.0, 3.1, 7.7, 12.7, 17.2, 21.4, 23.8, 22.7, 19.0, 12.7, 6.8, 3.0], // (max+min)/2
    rainMm: 741,
    source: 'https://it.wikipedia.org/wiki/Stazione_meteorologica_di_Bra',
  },
  'hermann-j-wiemer-late-harvest-riesling-2023': {
    station: 'Geneva Research Farm',
    distanceKm: 35,
    period: '1991 to 2020',
    monthlyC: [-4.9, -4.2, -0.1, 6.8, 13.6, 18.7, 21.1, 20.2, 16.3, 9.9, 3.8, -1.4],
    rainMm: 879,
    source: `${NOAA}/USC00303184.csv`,
  },
  'rukatac-bura-2025': {
    station: 'Korčula',
    distanceKm: 16.6,
    period: '1952 to 2018',
    monthlyC: [9.1, 9.3, 11.5, 14.5, 18.9, 22.8, 25.5, 25.2, 21.6, 17.7, 13.6, 10.5],
    rainMm: 1069,
    source: 'https://hrcak.srce.hr/file/366229',
  },
  'andrias-gvino-2023': {
    station: 'Sagarejo',
    distanceKm: 11,
    period: '1991 to 2020',
    monthlyC: [2.3, 3.0, 6.8, 11.8, 16.6, 20.8, 23.5, 23.5, 19.1, 13.7, 7.5, 3.9], // (max+min)/2
    rainMm: 732,
    source: `${WMO}/Region-6-WMO-Normals-9120/Georgia/CSV/Sagarejo_37556.csv`,
  },
  'selbach-incline-2024': {
    station: 'Bernkastel-Kues',
    distanceKm: 4.7,
    period: '1991 to 2020',
    monthlyC: [2.8, 3.4, 6.8, 10.7, 14.7, 17.9, 19.8, 19.3, 15.1, 10.9, 6.6, 3.6],
    rainMm: 690,
    source: 'https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/multi_annual/mean_91-20/',
  },
  'tobin-james-radiance-chardonnay-2023': {
    station: 'Santa Maria',
    distanceKm: 14,
    period: '1991 to 2020',
    monthlyC: [11.6, 12.0, 12.9, 13.7, 15.0, 16.4, 17.8, 18.1, 17.9, 16.8, 13.9, 11.2],
    rainMm: 338,
    source: `${NOAA}/USW00023273.csv`,
  },
  'song-cai-tung-toe-sparkling-rice-wine-rose-nv': {
    station: 'Điện Biên Phủ',
    distanceKm: 1.6,
    period: 'long-term',
    monthlyC: [16.5, 18.3, 21.0, 23.8, 25.5, 26.3, 25.9, 25.6, 24.9, 22.9, 19.7, 16.5],
    rainMm: 1784,
    allYear: true,
    source: 'https://en.wikipedia.org/wiki/%C4%90i%E1%BB%87n_Bi%C3%AAn_province',
  },
  'shofang-2025': {
    station: 'Qinhuangdao',
    distanceKm: 35,
    period: '1991 to 2020',
    monthlyC: [-5.6, -2.7, 3.7, 11.0, 17.3, 21.3, 24.7, 24.4, 19.8, 12.4, 3.9, -3.1],
    rainMm: 602,
    source: 'https://en.wikipedia.org/wiki/Qinhuangdao',
  },
  'tobin-james-silver-reserve-2021': {
    station: 'Paso Robles Airport',
    distanceKm: 9,
    period: '1991 to 2020',
    monthlyC: [8.9, 10.1, 11.9, 14.0, 17.4, 20.6, 23.0, 23.1, 21.1, 16.7, 11.6, 8.2],
    rainMm: 309,
    source: `${NOAA}/USW00093209.csv`,
  },
  'frisk-prickly-riesling-2026': {
    station: 'Wangaratta',
    distanceKm: 36,
    period: '1991 to 2020',
    monthlyC: [23.3, 22.5, 19.1, 14.6, 10.7, 8.4, 7.8, 8.6, 11.1, 14.0, 17.7, 20.5],
    rainMm: 587,
    source: `${WMO}/Region-5-WMO-Normals-9120/Australia/CSV/WangarattaAero_94889.csv`,
  },
  'starborough-2025': {
    station: 'Blenheim',
    distanceKm: 24,
    period: '1991 to 2020',
    monthlyC: [18.1, 17.9, 16.1, 13.5, 11.2, 8.8, 8.1, 9.2, 11.2, 13.1, 14.7, 16.8],
    rainMm: 639,
    source: 'https://figure.nz/chart/0XDWHElzb2bBqQMm-XcAOVwkRT0wYWzVh',
  },
  'dole-2021': {
    station: 'Sion',
    distanceKm: 1.4,
    period: '1991 to 2020',
    monthlyC: [0.5, 2.3, 7.2, 11.3, 15.3, 19.0, 20.6, 19.9, 15.7, 10.7, 5.0, 0.9],
    rainMm: 583,
    source: `${WMO}/Region-6-WMO-Normals-9120/Switzerland/CSV/Sion_06720.csv`,
  },
}

/** The growing season: April to October north of the equator, October to April south of it. */
export const growingSeason = (lat: number) =>
  lat >= 0 ? { label: 'April to October', months: [3, 4, 5, 6, 7, 8, 9] } : { label: 'October to April', months: [9, 10, 11, 0, 1, 2, 3] }

const toF = (c: number) => (c * 9) / 5 + 32

/** The climate line's numbers, in °F, inches, and miles, rounded the way they're shown. */
export function climateFacts(climate: StationClimate, lat: number) {
  const season = climate.allYear ? { label: 'all year', months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] } : growingSeason(lat)
  const seasonC = season.months.reduce((sum, m) => sum + climate.monthlyC[m], 0) / season.months.length
  return {
    season: season.label,
    seasonF: Math.round(toF(seasonC)),
    rainInches: climate.rainMm === null ? null : Math.round(climate.rainMm / 25.4),
    miles: climate.distanceKm / 1.609 < 1.5 ? 'about a mile' : `${Math.round(climate.distanceKm / 1.609)} miles`,
  }
}
