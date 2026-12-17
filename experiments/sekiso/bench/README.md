# JsonBloom virtual table benchmark

Run inside experiments/sekiso after installing the repository's root dependencies with pnpm and the experiment's dependencies with npm ci. Node 22.12+ is required.

```sh
npm install --no-save --package-lock=false playwright-core@1.65.1
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node bench/run.mjs benchmark.json
```

Alternatively set PLAYWRIGHT_CORE to an absolute path to an existing playwright-core/index.mjs and CHROME to a Chromium executable. The reference run used Chromium headless shell 151 on an Apple M1 Pro.

Each implementation gets a separate production bundle and a warmup. Five samples per size use the same four fields (id, name, score, active), 40 px rows, 360 px viewport including the header, and the same plugin-table rowWindow and tableRows. Every run verifies the initial viewport, eight short scrolls, middle, bottom and return to top. The test checks geometry, row count and cell text. Native mounts ScrollPanel.vue with the table plugin and a minimal viewer model. Sekiso renders basic text cells through one view, with framework-specific scroll state. No rich renderers, full JSON tree, accessibility parity or SSR in this test.

Times in milliseconds. inspect measures root classification excluding data generation. mount measures mounting through the first DOM commit and forced layout. scroll includes browser event dispatch delay after setting scrollTop. update starts at the scroll capture listener. Both end after the expected DOM change and forced layout, before paint. Summaries are medians, with nearest-rank p95 for 55 scrolls per configuration. No FPS or memory conclusions. Sizes are bytes for the table entry including the inspector. Full includes the framework. External excludes framework imports. CSS measured separately.
