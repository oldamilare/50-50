import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// These let the receipt scanner use more than one CPU core. Production gets the
// same headers from vercel.json.
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { headers },
  preview: { headers },
})
