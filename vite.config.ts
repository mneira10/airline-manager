import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  appType: 'mpa',
  plugins: [react()],
  build: {
    rolldownOptions: { input: ['index.html', 'play.html'] },
  },
  test: { include: ['src/**/*.test.ts'] },
})
