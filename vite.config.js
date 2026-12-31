import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: process.env.CAPACITOR === 'true' ? './' : '/TRANSLATE-CAMBODIA-2027/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
