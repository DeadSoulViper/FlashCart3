import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const extraAllowedHosts = (process.env.VITE_ALLOWED_HOSTS || '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

const devAllowedHosts = process.env.VITE_STRICT_ALLOWED_HOSTS === 'true'
  ? ['localhost', '127.0.0.1', ...extraAllowedHosts]
  : true

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: devAllowedHosts,
  },
})
