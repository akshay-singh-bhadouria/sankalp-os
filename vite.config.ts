import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/sankalp-os/' : '/',
  plugins: [react(), tailwind()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'charts', test: /node_modules[\\/](recharts|d3-|victory-|decimal.js|es-toolkit)/ },
            {
              name: 'framework',
              test: /node_modules[\\/](react-dom|scheduler|motion-|framer-motion|dexie)/,
            },
          ],
        },
      },
    },
  },
})
