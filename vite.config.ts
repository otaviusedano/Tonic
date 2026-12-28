import { copyFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Cross-origin isolation lets the neural voice (ONNX Runtime WebAssembly)
 * use several CPU threads. WebKit only knows `require-corp`, which blocks
 * cross-origin files unless they are requested with CORS: fonts, Hugging Face
 * downloads and Wikimedia audio all are (see `crossorigin` in index.html).
 */
const ISOLATION_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

/** GitHub Pages has no rewrite rules: each route needs a file, and 404.html catches the rest. */
const staticRoutes = (): Plugin => ({
  name: 'static-routes',
  apply: 'build',
  closeBundle: () => {
    const dist = path.resolve(import.meta.dirname, 'dist')
    for (const page of ['salvos.html', '404.html']) copyFileSync(path.join(dist, 'index.html'), path.join(dist, page))
  },
})

export default defineConfig(({ command, isPreview }) => ({
  // The published site lives at github.io/Tonic/; development stays at the root
  base: command === 'build' || isPreview ? '/Tonic/' : '/',
  plugins: [react(), staticRoutes()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: { headers: ISOLATION_HEADERS },
  preview: { headers: ISOLATION_HEADERS },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
}))
