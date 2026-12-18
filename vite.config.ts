import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

function source(pkg: string) {
  return fileURLToPath(new URL(`./packages/${pkg}/src/index.${pkg === 'react'
    ? 'tsx'
    : 'ts'}`, import.meta.url))
}
export default defineConfig({
  root: './playground',
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@jsonbloom/plugin-code/style.css': fileURLToPath(new URL('./packages/plugin-code/src/style.css', import.meta.url)),
      '@jsonbloom/plugin-code': source('plugin-code'),
      '@jsonbloom/plugin-table/style.css': fileURLToPath(new URL('./packages/plugin-table/src/style.css', import.meta.url)),
      '@jsonbloom/plugin-json-string': source('plugin-json-string'),
      '@jsonbloom/plugin-base64': source('plugin-base64'),
      '@jsonbloom/plugin-markdown': source('plugin-markdown'),
      '@jsonbloom/plugin-table': source('plugin-table'),
      '@jsonbloom/plugin-icon': source('plugin-icon'),
      '@jsonbloom/ui/style.css': fileURLToPath(new URL('./packages/ui/src/style.css', import.meta.url)),
      '@jsonbloom/ui': source('ui'),
      '@jsonbloom/react': source('react'),
      '@jsonbloom/core': source('core'),
      '@jsonbloom/vue': source('vue'),
    },
  },
})
