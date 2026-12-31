import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react' // ឬ vue / vanilla

export default defineConfig({
  plugins: [react()],
  base: '/TRANSLATE-CAMBODIA-2027/', // ឬ './' សម្រាប់ Capacitor/relative build
})
