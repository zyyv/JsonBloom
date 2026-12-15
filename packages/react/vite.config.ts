import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: { entry: 'src/index.tsx', formats: ['es'], fileName: 'index', cssFileName: 'style' },
    rolldownOptions: {
      external: [/^@ui-sdk\/core(?:\/|$)/, /^react(?:-dom)?(?:\/|$)/, '@superjson/core', '@superjson/ui'],
      output: { banner: "'use client'" },
    },
  },
})
