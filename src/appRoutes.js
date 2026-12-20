export const APP_PATHS = {
  panchang: '/panchang',
  calendar: '/calendar',
  events: '/events',
  learn: '/learn',
  muhurat: '/muhurat',
}

export function getAppScreen(pathname) {
  const path = pathname.replace(/\/$/, '')
  if (!path || path === '/index.html') return 'panchang'
  return Object.keys(APP_PATHS).find(screen => APP_PATHS[screen] === path)
}
