import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' => works on GitHub Pages (any repo name) and on StackBlitz.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false },
})
