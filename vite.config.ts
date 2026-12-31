import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import path from 'node:path'

// `--mode agents` (npm run dev:agents): a stable server for screenshots while files change

export default defineConfig(({ mode }) => ({
  plugins: [
    { enforce: 'pre', ...mdx({ providerImportSource: '@mdx-js/react', remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeSlug, rehypeKatex] }) },
    react({ include: /\.(mdx|tsx?|jsx?)$/ }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: { hmr: mode === 'agents' ? false : { overlay: true } },
  optimizeDeps: { include: ['d3', 'motion/react', 'three', '@react-three/fiber', '@react-three/drei', 'katex', 'lucide-react', '@mdx-js/react'] },
  build: { chunkSizeWarningLimit: 1500 },
}))
