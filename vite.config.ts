import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

const base = process.env.GITHUB_ACTIONS === 'true' ? '/UniMove-Showcase/' : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['unimove-icon.png'],
      manifest: {
        name: 'UniMove Parthenope',
        short_name: 'UniMove',
        description: 'Mobilità sostenibile per la comunità Parthenope.',
        theme_color: '#f5f8fc',
        background_color: '#f5f8fc',
        display: 'standalone',
        start_url: base,
        icons: [{ src: `${base}unimove-icon.png`, sizes: '1024x1024', type: 'image/png', purpose: 'any maskable' }],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/leaflet/') || id.includes('/node_modules/react-leaflet/')) return 'maps'
          if (id.includes('/node_modules/recharts/') || id.includes('/node_modules/d3-')) return 'charts'
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor'
        },
      },
    },
  },
})
