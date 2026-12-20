// Shared by the Vite app and the Node 22 notification engine. Inject each
// runtime's astronomy and civil-day helpers so Firebase can deploy this file alone.
const DAY = 86400000

export function createHoliResolver(astronomy, sunLongitude, midnight, sunrise, sunset) {
  const seasons = new Map()

  function phalgunaPurnima(year) {
    if (seasons.has(year)) return seasons.get(year)
    const phase = (angle, from, days) => astronomy.SearchMoonPhase(angle, from, days)?.date

    // The first new moon in sidereal Meena ends regular Phalguna.
    // Start before the ingress and step through actual lunations, including
    // years with an intercalary month. Both lunar systems share this full moon.
    let newMoon = phase(0, new Date(Date.UTC(year, 1, 1)), 32)
    while (newMoon && newMoon.getUTCMonth() <= 3 && sunLongitude(newMoon) < 330) {
      newMoon = phase(0, new Date(+newMoon + DAY), 31)
    }
    if (!newMoon || newMoon.getUTCMonth() > 3) return null
    const start = phase(168, newMoon, -20)
    const bhadraEnd = start && phase(174, start, 2)
    const end = bhadraEnd && phase(180, bhadraEnd, 2)
    if (!end) return null
    const period = { start, bhadraEnd, end }
    if (seasons.size >= 32) seasons.clear()
    seasons.set(year, period)
    return period
  }

  return function holiOffset(date, lat, lon, offset) {
    const day = +midnight(date, offset)
    const noon = new Date(day + DAY / 2)
    if (noon.getUTCMonth() < 1 || noon.getUTCMonth() > 3) return null
    const period = phalgunaPurnima(noon.getUTCFullYear())
    if (!period) return null
    const { start, bhadraEnd, end } = period
    const first = +midnight(start, offset)
    const last = +midnight(new Date(+end - 1), offset)
    if (day < first || day > last + DAY) return null

    // Prefer a Bhadra-free Purnima in the first fifth of the local night.
    // A tithi starting after Pradosh still belongs to that night's vigil.
    let bonfire = first
    for (let evening = first; evening <= last; evening += DAY) {
      const dusk = +sunset(new Date(evening), lat, lon, offset)
      const dawn = +sunrise(new Date(evening + DAY), lat, lon, offset)
      const pradoshEnd = dusk + (dawn - dusk) / 5
      if (Math.max(dusk, +bhadraEnd) < Math.min(pradoshEnd, +end)) {
        bonfire = evening
        break
      }
      if (+start >= pradoshEnd || +end <= dusk) continue
      bonfire = evening
      // Bhadra covers this Pradosh. A Purnima lasting through 3½ of the
      // next day's four daylight watches can defer the fire to that evening.
      const nextDusk = +sunset(new Date(evening + DAY), lat, lon, offset)
      if (+end >= dawn + (nextDusk - dawn) * 7 / 8) bonfire = evening + DAY
    }
    // The civil morning after the selected evening, even if a ritual runs
    // past midnight. Sunrise Pratipada can be absent or occur twice.
    return (day - bonfire) / DAY
  }
}
