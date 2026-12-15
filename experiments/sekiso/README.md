# SuperJson × Sekiso

Run from this directory with Node 22.12+ and npm. The experiment has its own lockfile and imports the working tree's core sources directly.

1. `npm ci`
2. `npm run dev` for the editable comparison.
3. `npm run build && npm test` to type-check, bundle both clients, and test the built DOM with jsdom.
4. `node standalone.mjs` to generate an offline dist/SuperJson.html after building.

shared.tsx defines a single Sekiso view. main.ts mounts it twice with the same inspector output. The native details elements have independent state. This is a sample-data demo, not a virtualized tree. Collapsed descendants are eagerly rendered. Branches show at most 100 children, palettes preview 12 colors, and tags are inline. No SSR or production library packaging is tested.
