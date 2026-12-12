import {defineConfig} from 'vite'
export default defineConfig({
  base: './',
  server: {hmr: false},
  build: {
    target: 'es2022',
    rollupOptions: {input:{main:'index.html', gallery:'gallery.html'}},
    chunkSizeWarningLimit: 1600,
  },
})
