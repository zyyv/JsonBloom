import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const source = (pkg: string) => fileURLToPath(new URL(`./packages/${pkg}/src/index.${pkg === 'react' ? 'tsx' : 'ts'}`, import.meta.url))
export default defineConfig({
  root: './playground',
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@superjson/ui/style.css': fileURLToPath(new URL('./packages/ui/src/style.css', import.meta.url)),
      '@superjson/ui': source('ui'),
      '@superjson/react': source('react'),
      '@superjson/core': source('core'),
      '@superjson/vue': source('vue'),
    },
  },
})
