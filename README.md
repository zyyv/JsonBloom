# SuperJson

SuperJson keeps JSON syntax visible, with inline color swatches, tag badges and hover previews. Expand arrays as JSON or open an optional chart, palette or table beside the source.

## Run locally

Use Node 22.12+ and pnpm 10.

```sh
pnpm install
pnpm play
```

The playground imports the workspace sources with Vite aliases. Edit `playground/src/sample.json` to change the fixture. The app resolves preview paths against the local origin.

## Packages

- `@superjson/core` provides the framework-independent inspector, semantic plugins, table alignment and chart coordinates.
- `@superjson/vue` provides the Vue 3.5+ viewer, raw views, progressive rendering and previews.
- TODO — add a React adapter over the same inspector.

```vue
<script setup lang="ts">
import { SuperJson } from '@superjson/vue'
import '@superjson/vue/style.css'

const data = {
  profile: { theme: '#674ae8', tags: ['Vue', 'Design'] },
  visitors: [3, 5, 2, 8],
  users: [{ id: 1, joinedAt: 1735689600000 }],
}
</script>

<template>
  <SuperJson show-line-numbers :table-max-height="360" :data="data" :rules="{ 'users.*.id': false }" />
</template>
```

## Recognition

Call `createInspector(options)(data)` on parsed JSON. Use `node.children(offset, limit)` to materialize a range. Array recognition checks the full array for consistency. Only the requested rows become nodes.

Built-ins recognize hex colors, HTTP(S) links and images, email, ISO timestamps, timestamp-like numeric fields, tags, palettes, numeric series and uniform flat records. Expand mixed structures recursively.

- `plugins` adds detectors returning a score or boolean. True scores 100. Higher scores win and user plugins win ties with built-ins.
- `rules` maps dot paths to plugin names or false. A wildcard matches one segment. More specific paths win. Forced plugins must still pass their shape checks.
- `disabled` excludes plugin names. `renderers` maps a semantic name to a Vue component receiving a node prop. See the status badge in the playground.
- `iframeOrigins` allows exact trusted origins for sandboxed link previews. The default list is empty. Image previews load on hover or focus. Disable the image plugin for untrusted remote images.

## Verification

Run `pnpm build` first to generate both package exports and declarations. Then run `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build:play`.

## Display options

`showLineNumbers` defaults to false. It numbers visible JSON lines, skipping wrapped continuations and preview panels. Folding a node renumbers the following lines.

`tableMaxHeight` sets the table viewport height limit in pixels, including its sticky header. The default is 360 and the minimum is 80. The table mounts only the visible range plus overscan. Rows are 40px high. Keep custom table cells on one line.
