import { cities } from './cities.js'

export const muhuratLocations = Object.fromEntries([
  ...cities,
  { name: 'Madurai', lat: 9.9252, lon: 78.1198 },
  { name: 'Tirupati', lat: 13.6355, lon: 79.4236 },
  { name: 'Vijayawada', lat: 16.5062, lon: 80.6480 },
  { name: 'Warangal', lat: 17.9821, lon: 79.5971 },
].map(({ name, lat, lon }) => [name, { lat, lon }]))
