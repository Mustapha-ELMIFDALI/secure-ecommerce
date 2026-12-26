import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// strictPort : l'API n'autorise que http://localhost:5173 (CORS), un autre port serait refusé.
export default defineConfig({
  plugins: [react()],
  // Aucune ressource intégrée en « data: » : la CSP n'autorise que les fichiers du site.
  build: { assetsInlineLimit: 0 },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
})
