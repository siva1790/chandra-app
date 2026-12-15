import { cities } from './cities.js'

const multiTraditionCities = new Set(['Bengaluru', 'Chennai', 'Mumbai', 'Pune', 'Delhi'])

export const multiTraditionMuhuratLocations = Object.fromEntries(
  cities.filter(({ name }) => multiTraditionCities.has(name))
    .map(({ name, lat, lon }) => [name, { lat, lon }]),
)
