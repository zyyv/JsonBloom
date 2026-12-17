import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
  ],
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: 'index',
      cssFileName: 'style',
    },
    rolldownOptions: {
      external: [
        /^(?:prettier|shiki)(?:\/|$)/,
        'flourite',
        '@jsonbloom/vue',
        'vue',
        '@jsonbloom/core',
        '@jsonbloom/ui',
      ],
    },
  },
})
