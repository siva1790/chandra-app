export const APP_PATHS = {
  panchang: '/panchang',
  calendar: '/calendar',
  events: '/events',
  learn: '/learn',
  muhurat: '/muhurat',
}

export const LEARN_PATHS = [
  '/learn/festivals',
  '/learn/vaikunta-ekadashi',
  '/learn/makar-sankranti',
  '/learn/maha-shivaratri',
  '/learn/holika-dahan',
  '/learn/holi',
  '/learn/buddha-purnima',
  '/learn/diwali',
]

export function getAppScreen(pathname) {
  const path = pathname.replace(/\/$/, '')
  if (LEARN_PATHS.includes(path)) return 'learn'
  if (!path || path === '/index.html') return 'panchang'
  return Object.keys(APP_PATHS).find(screen => APP_PATHS[screen] === path)
}

// Match calendar IDs across regional labels. Only Vaikunta is an annual Ekadashi.
export function festivalArticlePath({ id, type }) {
  if (id === 'ekadashi' && type !== 'major') return
  const slug = {
    'makar-sankranti-pongal': 'makar-sankranti',
    'diwali-deepavali': 'diwali',
    ekadashi: 'vaikunta-ekadashi',
  }[id] ?? id
  const path = '/learn/' + slug
  if (path !== '/learn/festivals' && LEARN_PATHS.includes(path)) return path
}
