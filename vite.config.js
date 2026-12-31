import { defineconfig } from 'vite'
import react from '@vitejs/plugin-react' // ឬ vue / vanilla

export default defineconfig({
  plugins: [react()],
  base: '/TRANSLATE-CAMBODIA-2027/', // ឬ './' សម្រាប់ capacitorld
})
