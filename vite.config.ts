import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (['three', '@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'].some(p => id.includes(p))) {
            return 'three-vendor'
          }
          if (id.includes('@xyflow')) return 'flow-vendor'
        },
      },
    },
  },
})
