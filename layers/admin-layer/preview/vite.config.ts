import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/preview/',
  plugins: [vue(), ui()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '~~': fileURLToPath(new URL('../../', import.meta.url)),
    },
  },
  server: {
    headers: {
      'Content-Security-Policy': 'frame-ancestors *',
      'X-Frame-Options': 'ALLOWALL',
    },
  },
})
