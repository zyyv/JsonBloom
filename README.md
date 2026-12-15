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

## Plugins

The [Core catalog](packages/core/src/plugins/index.ts) lists nine built-ins in registration order. Each has a [Vue view](packages/vue/src/plugins.ts). The playground registers one additional user plugin.

| Plugin | Source | Recognizes and displays |
| --- | --- | --- |
| [color](packages/core/src/plugins/color.ts) | Built-in | Hex color with a swatch |
| [image](packages/core/src/plugins/image.ts) | Built-in | HTTP(S) image URL with a hover preview |
| [url](packages/core/src/plugins/url.ts) | Built-in | HTTP(S) link with an optional trusted preview |
| [email](packages/core/src/plugins/email.ts) | Built-in | Email address as a mail link |
| [timestamp](packages/core/src/plugins/timestamp.ts) | Built-in | ISO date-time or timestamp field with a UTC hint |
| [tags](packages/core/src/plugins/tags.ts) | Built-in | String arrays in tag-like fields with inline badges for short lists |
| [palette](packages/core/src/plugins/palette.ts) | Built-in | Hex color array with a palette panel |
| [chart](packages/core/src/plugins/chart.ts) | Built-in | Two or more finite numbers as a line chart |
| [table](packages/core/src/plugins/table.ts) | Built-in | Flat records with matching keys as a virtualized table |
| [status](playground/src/plugins.ts) | Playground only | Status field with a badge |

Access an individual detector by name or use the full preset.

```ts
import { createInspector, plugins } from '@superjson/core'

const inspect = createInspector({ builtins: [plugins.color, plugins.palette] })
```

### Defining a plugin

Each inspector has its own registry. Use `definePlugin` from `@superjson/core` for recognition and formatting. Use `defineVuePlugin` from `@superjson/vue` to bundle the same hooks with components. Plain plugin objects still work.

```vue
<script setup lang="ts">
import { defineVuePlugin, type NodeProps, SuperJson } from '@superjson/vue'
import { h } from 'vue'

const status = defineVuePlugin({
  name: 'status',
  accepts: value => typeof value === 'string',
  detect: ({ key }) => key === 'status',
  format: ({ value }) => String(value).toUpperCase(),
  renderer: ({ node }: NodeProps) => h('strong', node.text),
})
</script>

<template>
  <SuperJson :data="{ status: 'ready' }" :plugins="[status]" />
</template>
```

### Resolution order

1. Register user plugins first, followed by the default preset. The first definition of a name owns all its hooks and views. A same-name replacement removes the original even when the replacement declines a value.
2. Exclude every name in `disabled`. Pass `builtins: []` for user plugins only. To select a subset, filter `builtins` from Core or `vueBuiltins` from Vue and pass the result as `builtins`.
3. Apply the most specific matching rule. A named rule bypasses `detect` and still checks `accepts`. A false rule, missing plugin or rejected shape leaves the node unclassified.
4. Otherwise, evaluate eligible detectors. The highest positive score wins, with ties going to the first registered plugin. Only the winner formats `node.text`. The original data remains available as `node.value`.

Use `createPluginRegistry(options)` for standalone `get(name)` and `resolve(context)` calls. An inspector exposes `getPlugin(name)`. The selected name is available as `node.pluginName`, while `node.kind` falls back to the JSON type.

### Vue views

| Hook | Behavior |
| --- | --- |
| `renderer` | Adds a component beside the JSON literal or supplies the table cell. An explicit `renderers[name]` takes precedence. |
| `valueView` | Renders a scalar with props `{ node, text }`. The tree supplies escaped JSON syntax and tables supply formatted text. |
| `panel`, `icon` | Adds a preview toggle to the branch. The panel mounts when opened. The icon is optional. |
| `inline(node)`, `itemView` | Lays out scalar arrays inline when all items fit the current render limit. The optional item component receives each child node. |

Components other than icons and `valueView` receive `{ node }`. Use the exported `NodeProps` and `ValueProps` types for functional components.

## Verification

Run `pnpm build` first to generate both package exports and declarations. Then run `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build:play`.

## Display options

`showLineNumbers` defaults to false. It numbers visible JSON lines, skipping wrapped continuations and preview panels. Folding a node renumbers the following lines.

`tableMaxHeight` sets the table viewport height limit in pixels, including its sticky header. The default is 360 and the minimum is 80. The table mounts only the visible range plus overscan. Rows are 40px high. Keep custom table cells on one line.
