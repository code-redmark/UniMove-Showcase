import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'unimove-icon.svg'],
      manifest: {
        name: 'UniMove Parthenope',
        short_name: 'UniMove',
        description: 'Mobilità sostenibile per la comunità Parthenope.',
        theme_color: '#f5f8fc',
        background_color: '#f5f8fc',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: '/unimove-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
    }),
  ],
})
