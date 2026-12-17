import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/main.jsx', 'src/test/**'],
      reporter: ['text', 'html', 'lcov'],
    },
  },
  server: {
    port: 5173,
    proxy: {
      // API_URL omogoča backend na drugem portu (npr. ko je 3000 zaseden)
      '/api': process.env.API_URL || 'http://localhost:3000',
    },
  },
})
