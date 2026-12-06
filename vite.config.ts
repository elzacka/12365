import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// Repoet ligger på elzacka.github.io/12365/, så bygget må prefikse alle assets.
const base = '/12365/'

// Production only (HMR needs inline scripts). Defence in depth, and Samsung
// Internet and other Android browsers then treat the app as safe to install.
const productionCsp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self'",
  "media-src 'self'",
  "connect-src 'self'",
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "font-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ')

const securityHeadersPlugin = {
  name: 'inject-prod-security-headers',
  apply: 'build' as const,
  transformIndexHtml(html: string) {
    const tags = [
      `<meta http-equiv="Content-Security-Policy" content="${productionCsp}" />`,
    ].join('\n    ')
    return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${tags}`)
  },
}

// Sveltia CMS at /12365/cms/, dev server only. Served raw, without the Vite
// client, whose reload on file change would interrupt a save.
const cmsPagePlugin: Plugin = {
  name: 'cms-page',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use(`${base}cms`, (req, res, next) => {
      if (!['/', '/index.html'].includes(req.url?.split('?')[0] ?? '')) return next()
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(readFileSync('cms/index.html'))
    })
  },
}

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    securityHeadersPlugin,
    cmsPagePlugin,
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      includeAssets: [
        'favicon.svg',
        'favicon-32.png',
        'favicon-48.png',
        'logo-header.png',
        'icons/*.png',
      ],
      manifest: {
        id: base,
        name: '1-2-365',
        short_name: '1-2-365',
        description: 'Slå opp, lær og få mer ut av Microsoft 365',
        lang: 'nb',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'portrait',
        // Unngår at appen åpner et nytt vindu/ny fane hver gang den startes på
        // nytt fra hjemskjerm/OS mens den allerede er åpen et sted.
        launch_handler: {
          client_mode: 'navigate-existing',
        },
        theme_color: '#ffffff',
        background_color: '#f8fafc',
        categories: ['education', 'productivity'],
        prefer_related_applications: false,
        icons: [
          {
            src: `${base}icons/icon-192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${base}icons/icon-384.png`,
            sizes: '384x384',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${base}icons/icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${base}icons/icon-maskable-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,json}'],
        // Videoer og videominiatyrer skal ikke precaches — de er for store og hentes ved behov.
        globIgnores: ['videos/**/*'],
      },
    }),
  ],
})
