import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' makes every built asset path relative, so the app works on
// GitHub Pages under any repository subpath (e.g. /equity-simulator/).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
