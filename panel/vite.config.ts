import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Relative base: the same build works from the site root or a subfolder.
export default defineConfig({ base: './', plugins: [vue()], server: { port: 5173, strictPort: true } })
