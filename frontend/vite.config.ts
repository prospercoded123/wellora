import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // One copy of React, even if node_modules holds two (npm installed over a pnpm tree).
    dedupe: ['react', 'react-dom'],
  },
  // Bundled up front, so opening the lazy filter dialog doesn't make the dev server re-bundle mid-visit.
  optimizeDeps: { include: ['@headlessui/react'] },
})
