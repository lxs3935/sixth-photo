import { defineConfig } from 'vite'
import { copyFileSync, readdirSync } from 'node:fs'

const wasm = 'node_modules/@mediapipe/tasks-vision/wasm'
for (const file of readdirSync(wasm)) {
  if (/^vision_.*\.(wasm|js)$/.test(file)) copyFileSync(wasm+'/'+file, 'public/mediapipe/'+file)
}
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 620,
    rollupOptions: { output: { manualChunks: {three: ['three'], gsap: ['gsap']} } }
  }
})
