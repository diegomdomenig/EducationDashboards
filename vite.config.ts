import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import path from 'node:path'

const agents = !!process.env.NO_HMR // stable server for screenshots while files change

export default defineConfig({
  plugins: [
    { enforce: 'pre', ...mdx({ providerImportSource: '@mdx-js/react', remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeSlug, rehypeKatex] }) },
    react({ include: /\.(mdx|tsx?|jsx?)$/ }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: { hmr: agents ? false : { overlay: true } },
  optimizeDeps: { include: ['d3', 'motion/react', 'three', '@react-three/fiber', '@react-three/drei', 'katex', 'lucide-react', '@mdx-js/react'] },
  build: { chunkSizeWarningLimit: 1500 },
})
