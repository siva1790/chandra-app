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
