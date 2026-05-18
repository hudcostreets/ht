import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const allowedHosts = process.env.VITE_ALLOWED_HOSTS?.split(',') ?? []

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/', // For custom domain deployment
  server: {
    host: true,
    port: 3173,
    allowedHosts,
  },
})
