import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { PUBLIC_PANCHANG_CITIES, getPublicPanchangCityFromPath } from './src/publicPanchangCities.js'
import { LEARN_PATH, isPublicLearnPath } from './src/publicLearn.js'
import { LEARN_PATHS, APP_PATHS, getAppScreen } from './src/appRoutes.js'

// Vite's SPA fallback otherwise serves the homepage for this extensionless URL.
// Keep development/preview aligned with the explicit Vercel rewrite.
const publicPageRoutes = () => {
  const configure = (server, preview) => {
    server.middlewares.use((req, res, next) => {
      const [pathname, query] = (req.url || '').split('?')
      const city = getPublicPanchangCityFromPath(pathname)
      const screen = getAppScreen(pathname)
      const path = pathname.replace(/\/$/, '')
      if ((screen && path === APP_PATHS[screen]) || LEARN_PATHS.includes(path)) {
        const entry = preview ? `${path}/index.html` : '/index.html'
        req.url = entry + (query ? `?${query}` : '')
      } else if (isPublicLearnPath(pathname)) {
        req.url = `${LEARN_PATH}/index.html${query ? `?${query}` : ''}`
      } else if (city) {
        req.url = `${city.path}/index.html${query ? `?${query}` : ''}`
      } else if (pathname.startsWith('/panchang/') || pathname.startsWith('/learn/')) {
        res.statusCode = 404
        res.end('Page not found')
        return
      }
      next()
    })
  }
  return {
    name: 'chandra-public-routes',
    configureServer: server => configure(server, false),
    configurePreviewServer: server => configure(server, true),
  }
}

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        learn: 'learn/panchang-basics/index.html',
        ...Object.fromEntries(PUBLIC_PANCHANG_CITIES.map(city => [city.slug, `panchang/${city.slug}/index.html`])),
      },
      output: {
        manualChunks(id) {
          const match = id.match(/\/(telugu|purnimanta|tamil)Muhurat2027\.js$/)
          if (match) return `muhurat-${match[1]}`
        },
        entryFileNames: 'assets/[name]-[hash]-r2.js',
        chunkFileNames: 'assets/[name]-[hash]-r2.js',
        assetFileNames: 'assets/[name]-[hash]-r2[extname]',
      },
    },
  },
  plugins: [
    publicPageRoutes(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      // injectManifest lets us write a custom sw.js that handles both
      // Workbox precaching AND FCM push events in one file.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      manifest: false,
      injectManifest: {
        // Only precache the app shell
        globPatterns: ['illustrations/*.svg', 'index.html', 'radius-tokens.css', 'typography-tokens.css', 'assets/**/*.{js,css}'],
        globIgnores: ['assets/CalendarPdfPage-*.js'],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    })
  ]
})
