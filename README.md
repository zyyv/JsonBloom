# JsonBloom

JsonBloom keeps JSON syntax visible, with inline color swatches, tag badges and hover previews. Expand arrays as JSON or open an optional chart, palette or table beside the source.

[Website](https://json.zyyv.dev/) · [Open the playground](https://json.zyyv.dev/play)

Cloudflare Pages builds the `jsonbloom` project on every push to `main`. It builds the workspace packages with `pnpm run build`, then runs `pnpm run build:play` from the repository root and publishes `playground/dist` after a successful build.

## Run locally

Use Node 26 and pnpm 12.29.0 (pinned in `package.json`).

```sh
pnpm install
pnpm play
```

Choose Vue or React in the header. Edit JSON under **Raw**, then choose **Enhanced**. Both adapters read the same document. Invalid JSON keeps the last valid preview and disables Enhanced until corrected. The playground imports workspace sources with Vite aliases. Edit `playground/src/sample.json` to change the fixture. The app resolves preview paths against the local origin.

### Explore a document

Use **Open JSON** or drop a file on the workspace. Raw edits are checked after 180 ms of inactivity. **Enhanced** validates immediately and commits the parsed document. Parse errors display a line and column.

Search keys and scalar values with **Find keys or values**. Enter and Shift+Enter move between matching rows. Escape clears the search and restores the previous tree view. Matches beyond the current page open directly at the relevant window. Use **Expand all** or **Collapse all** to reset the tree. Expansion respects pagination and stops automatically opening branches after 2,000 lines or 64 levels. For deeper matches, the viewer highlights the ancestor at the limit.

Hover a row or tab to its **···** button to copy its JSON value, key or JSONPath. On touch devices these controls stay visible. A string value includes its JSON quotes. Paths use brackets for indices and keys containing punctuation.

## Packages

- `@jsonbloom/core` provides the framework-independent inspector, semantic plugins and chart coordinates.
- `@jsonbloom/ui` owns the Sekiso tree view, shared badges, preview logic and styles.
- `@jsonbloom/vue` provides the Vue 3.5+ component and native Vue plugin hooks.
- `@jsonbloom/plugin-json-string` expands stringified objects and arrays as read-only trees.
- `@jsonbloom/plugin-base64` decodes UTF-8 text and raster images locally.
- `@jsonbloom/plugin-markdown` renders formatted text without activating embedded HTML or remote resources.
- `@jsonbloom/plugin-code` provides code detection, highlighting and formatting.
- `@jsonbloom/plugin-icon` provides named SVG previews.
- `@jsonbloom/plugin-table` aligns records with optional fields by key and renders a virtualized table.
- `@jsonbloom/react` provides the React 19 component and native React plugin hooks.

These examples use local workspace packages. Each application needs only its framework adapter and the matching stylesheet. The two adapters share the inspector and Sekiso view. They mount links, buttons, interactive SVG charts and scroll containers through framework outlets.

### Vue

```vue
<script setup lang="ts">
import { JsonBloom } from '@jsonbloom/vue'
import '@jsonbloom/vue/style.css'

const data = {
  profile: {
    theme: '#674ae8',
    tags: ['Vue', 'Design']
  },
  visitors: [3, 5, 2, 8],
  users: [
    { id: 1, joinedAt: 1735689600000 }
  ],
}
</script>

<template>
  <JsonBloom show-line-numbers :data="data" :rules="{ 'users.*.id': false }" />
</template>
```

### React

```tsx
import { JsonBloom } from '@jsonbloom/react'
import '@jsonbloom/react/style.css'

const data = {
  profile: {
    theme: '#674ae8',
    tags: ['React', 'Design']
  },
  visitors: [3, 5, 2, 8],
  users: [
    { id: 1, joinedAt: 1735689600000 }
  ],
}

export function Inspector() {
  return <JsonBloom data={data} showLineNumbers />
}
```

Pass parsed JSON. Replace the data object when editing it. The viewer keeps folding and panel state per instance and resets it when its model is replaced. Changing line numbers, theme, icons, search focus or table height preserves folding and panels in both adapters. Keep plugin arrays and rules stable between React renders. In server-component apps create plugin functions in a client module.

## SVG icons

The Vue and React viewers use local SVG paths with a 24 × 24 viewBox and currentColor strokes. The optional `icon` prop accepts a partial map for `fold`, `chart`, `table`, `palette`, `email`, `phone`, `link` and `image`. A string supplies the SVG path's `d` value. Set an entry to `false` to hide its icon. Omitted entries keep their defaults.

```vue
<JsonBloom :data="data" :icon="{ chart: 'M3 19L10 9L15 14L21 4', email: false }" />
```

```tsx
<JsonBloom data={data} icon={{ chart: 'M3 19L10 9L15 14L21 4', email: false }} />
```

Built-in SVGs live in [icons](packages/ui/src/icons). Playground code blocks show the original source first. A floating button switches between Format and Origin. The first Format click loads Prettier and the required parser plugins on demand. Copy writes the visible version to the clipboard and shows a checkmark on success.

Both adapters export `icons` and `IconMap`. A shared plugin can set `icon: icons.chart` for its annotation or panel toggle. An annotation can also provide its own `icon` per value. Native plugins still accept framework components. Use path data only, without SVG markup.

The [icon plugin](packages/plugin-icon/src/index.ts) checks only the string value. Bare names like `palette` stay plain text even in an `icon` field. It recognizes Iconify values in any field, including `hugeicons:moon-slow-wind` and `hugeicons-moon-slow-wind`, with or without the `i-` prefix. For known collections, the browser requests the named SVG from `api.iconify.design` as an image. The original text stays visible if loading fails. Disable the plugin to avoid external icon requests.

## String previews

Open **previews** in the playground sample. Choose **JSON**, **Base64** or **Markdown** beside a value to open its panel. Long literals scroll horizontally. The row menu copies the original JSON literal with quotes. **Copy** inside a panel writes the decoded JSON text, decoded UTF-8 text or Markdown source.

Register any subset with either framework. Pass the array as `:plugins="plugins"` in Vue or `plugins={plugins}` in React. The adapter stylesheet includes the panel styles.

```ts
import { base64Plugin } from '@jsonbloom/plugin-base64'
import { jsonStringPlugin } from '@jsonbloom/plugin-json-string'
import { markdownPlugin } from '@jsonbloom/plugin-markdown'

const plugins = [
  jsonStringPlugin({ maxDepth: 3 }),
  base64Plugin(),
  markdownPlugin(),
]
```

- **JSON** recognizes complete objects and arrays. Nested trees use their own folding and paging state. Only the JSON string detector runs inside them. The default limit is three encoded layers, capped at eight. Set `maxDepth: 0` to disable it. The tree uses JavaScript number precision. Copy preserves the original digits and whitespace.
- **Base64** accepts canonical standard Base64 and supported Base64 data URLs. It checks PNG, JPEG, GIF and WebP signatures and rejects mismatched image types. For short or ambiguous text use a field ending in `base64` or `b64`. Plain input without a hint needs at least eight characters and padding, decoded whitespace, punctuation or non-ASCII text.
- **Markdown** recognizes headings, fenced code, quotes, lists, bold text, links and fields named `markdown`, `md` or `readme`. It parses on first open. HTML stays literal, links show their labels and images show alt text. Rendering stops after 48 levels.
- JSON and Base64 detection skip strings over 1,048,576 UTF-16 code units. Markdown skips strings over 65,536. Disable individual plugins under **User plugins** or with `{ disabled: true }`. The code plugin can still recognize source snippets when a preview is disabled.

## Inspect colors

The `color` plugin shows a swatch beside each color value. Click the swatch or focus it and press Enter to inspect the color. Escape or a click outside dismisses the popover. Choose **Palette** beside an array and select a color to compare values without changing the JSON. Long palettes load 32 entries at a time.

The [color plugin](packages/core/src/plugins/color.ts) uses [magic-color](https://github.com/zyyv/magic-color) 2.4.0. It recognizes CSS color names, HEX with a leading #, RGB, HSL, HSB, Lab, LCH, OKLab and OKLCH strings supported by that parser. Bare hex-like identifiers are left alone. Named colors in a tags field keep the tag layout.

- Click a HEX, RGB, HSL or OKLCH value to copy it. Alpha is included for translucent colors. Clipboard writes require a secure context such as localhost or HTTPS.
- The panel displays an approximate color name and the WCAG ratios for black and white text on the displayed sRGB color. Translucent backgrounds are composited over white.
- Click any of the 11 theme steps from 50 through 950 to copy an opaque shade generated by `mc.theme`. The source color is shown separately.
- The Core package exports `isColor(value)`, `colorPaint(source)` and `describeColor(source)`. Check `isColor` before calling the other two on external input. Theme generation only runs when details are requested.

Try editing `workspace.themeColor` or `colorSpaces` in the playground. Swatch buttons use the native HTML Popover API.

## Recognition

Call `createInspector(options)(data)` on parsed JSON. Use `node.children(offset, limit)` to materialize a range. Array recognition checks the full array for consistency. Only the requested rows become nodes. Each inspection caches up to 4,096 child nodes. Treat nodes and data as immutable. Inspect a new root after editing data and keep detectors pure.

Boolean values are toggle buttons in the tree and table. Each toggle updates the original object or array in place and emits Vue **`@change`** or calls React **`onChange`** with a `BooleanChange` object containing `{ path, previousValue, value, data }`. For example, toggling `rows[0].active` gives the path `['rows', 0, 'active']`. For a boolean root, the path is `[]`. Assign the event's `data` back to your state to keep the new primitive value.

Both viewers accept an optional `focusPath` array of zero-based child positions and an `onSelectNode(node, trigger)` callback to enable the row menu button. Child positions follow `Object.keys` order for objects. The callback receives the node with its original key-based `node.path` and the button that opened the actions.

Built-ins recognize colors, HTTP(S) links and images, email, phone numbers, ISO timestamps, timestamp-like numeric fields, tags, palettes and numeric series. The optional table plugin recognizes arrays of records. Expand mixed structures recursively.

- `plugins` adds detectors returning a score, boolean or `{ score, meta }`. The winning metadata is available on `node.meta`. Optional `types` restricts the plugin to specific JSON types. True scores 100. User plugins run first. Built-ins run only if no user plugin matches.
- `rules` maps dot paths to plugin IDs or false. A wildcard matches one segment. More specific paths win. Forced plugins must still pass their shape checks.
- `renderers` maps a plugin ID to a framework component receiving a node prop. See the status badge in the playground.
- `iframeOrigins` allows exact trusted origins for sandboxed link previews. The default list is empty. Image previews load on hover or focus. Disable the `url` plugin for untrusted remote images.

## Plugins

The [Core catalog](packages/core/src/plugins/index.ts) lists five built-ins in registration order. The [shared view](packages/ui/src/view.tsx) renders them for both adapters. The playground registers four additional user plugins.

| Plugin | Source | Recognizes and displays |
| --- | --- | --- |
| [color](packages/core/src/plugins/color.ts) | Built-in | Interactive swatches and a selectable palette for color arrays |
| [url](packages/core/src/plugins/url.ts) | Built-in | HTTP(S) links with optional trusted previews, images with hover previews, `mailto:` email links and `tel:` phone links |
| [timestamp](packages/core/src/plugins/timestamp.ts) | Built-in | ISO date-time or timestamp field with a UTC hint |
| [tags](packages/core/src/plugins/tags.ts) | Built-in | String arrays in tag-like fields with inline badges for short lists |
| [chart](packages/core/src/plugins/chart.ts) | Built-in | Two or more finite numbers as a line chart |
| [table](packages/plugin-table/src/index.ts) | `@jsonbloom/plugin-table` | Virtualized records with optional and mixed-type fields |
| [code](packages/plugin-code/src/detect.ts) | `@jsonbloom/plugin-code` | Flourite-assisted detection, Shiki highlighting and optional Prettier formatting. Snippets over 100,000 characters remain copyable as plain text. |
| [icon](packages/plugin-icon/src/index.ts) | `@jsonbloom/plugin-icon` | Iconify SVG previews |
| [status](playground/src/plugins.ts) | Playground only | Status field with a badge |

Install each optional plugin independently. Only `@jsonbloom/plugin-code` requires Vue 3.5+. For Vue, pass the following array to the viewer's `plugins` prop.

```ts
import { codePlugin } from '@jsonbloom/plugin-code'
import { iconPlugin } from '@jsonbloom/plugin-icon'
import { tablePlugin } from '@jsonbloom/plugin-table'
import '@jsonbloom/plugin-code/style.css'
import '@jsonbloom/plugin-table/style.css'

const plugins = [
  iconPlugin(),
  codePlugin(),
  tablePlugin()
]
```

To enable tables in Vue or React, import `tablePlugin` and its stylesheet and pass `[tablePlugin()]` to the viewer. Without registration, arrays of records remain ordinary JSON.

Table detection looks for a field shared by at least two records. Empty objects are allowed. A single populated record with a scalar field also qualifies. Arrays mixing records with primitives, nulls or arrays stay in the tree. For records with completely disjoint keys, use a rule such as `{ rows: 'table' }`.

Opening a table collects keys across all rows in first-seen order and caches them for scrolling. A **?** marks optional columns. Hover a header to see its observed JSON types, for example `note?: null | string`. Missing cells show **—**. Explicit nulls, empty strings, zero and false keep their values. Nested objects and arrays show their field or item counts. Expand the JSON tree to inspect them.

`tableColumns(records)` returns each key, its observed types and whether it is optional. `tableRows(nodes, keys)` returns aligned cells, with `undefined` for missing fields. Omit keys to infer them from the supplied nodes. For a virtual window, pass the full column key list. Both helpers, `rowWindow` and `tableOffset` are exported by `@jsonbloom/plugin-table`.

React can use `iconPlugin()` and `tablePlugin()` directly. The code block uses a Vue custom element. See [ReactViewer.vue](playground/src/ReactViewer.vue) for the React `valueView` using `codeProps`.

The `url` plugin recognizes `tel:` links and international numbers starting with `+` in any field. It also recognizes local numbers in `phone`, `mobile`, `tel`, `telephone` and `cell` fields, including variants like `phoneNumber` and `mobile_number`. Numbers must have 7–15 digits. Use strings to preserve leading zeros. The viewer keeps the original text and removes formatting from the dial link.

Use `plugins.color()` for both single colors and palettes, and `plugins.url()` for links, images, email addresses and phone numbers. In configuration and rules, replace `palette` with `color` and replace both `image` and `email` with `url`. The display kinds (`node.kind`) remain `palette`, `image` and `email` for renderer overrides.

```ts
import { createInspector, plugins } from '@jsonbloom/core'

const inspect = createInspector({
  builtins: [
    plugins.color(),
    plugins.url()
  ]
})
```

### Disable and replace built-ins

Pass the same options to Core, Vue or React. Use an existing ID to replace a plugin or a new ID to add one. Older plugins can still use `name` when `id` is absent. `node.pluginName` remains an alias for `node.pluginId`.

```ts
import { createInspector, definePlugin, plugins } from '@jsonbloom/core'

const timestamp = definePlugin({
  id: 'timestamp',
  detect: ({ key, value }) => key === 'createdAt' && typeof value === 'number',
  format: ({ value }) => new Date(Number(value) * 1000).toUTCString(),
})

const inspect = createInspector({
  plugins: [
    plugins.color(),
    plugins.url({ disabled: true }),
    timestamp(),
  ],
})
```

Call each factory when building the array. All factories accept `{ disabled: boolean }`. The shorthand `{ id: 'url', disabled: true }` also works. Listing a built-in in `plugins` keeps it below user plugins and leaves the rest of the default preset enabled. Use `builtins: []` to start with an empty preset.

### Share a plugin across Vue and React

```ts
import { defineViewPlugin } from '@jsonbloom/ui'

export const status = defineViewPlugin({
  id: 'status',
  accepts: value => typeof value === 'string',
  detect: ({ key }) => key === 'status',
  annotate: node => ({
    text: node.text,
    tone: node.text === 'Active'
      ? 'success'
      : 'neutral',
  }),
})
```

Pass the same array of plugins to either component. Vue accepts `:plugins="[status()]"` and React accepts `plugins={[status()]}`. The [playground plugin](playground/src/plugins.ts) is a working example. Both adapters re-export `defineViewPlugin`. An annotation follows the literal in a tree and supplies the cell content in a table. Its text is escaped. Return undefined to omit it. Tones are `neutral`, `success`, `warning` and `danger`. Use `inline(node)` to request compact scalar arrays.

### Framework-specific components

```tsx
import type { NodeProps } from '@jsonbloom/react'
import { defineReactPlugin } from '@jsonbloom/react'

export const status = defineReactPlugin({
  id: 'status',
  detect: ({ key }) => key === 'status',
  renderer: ({ node }: NodeProps) => <strong>{node.text}</strong>,
})
```

Each inspector has its own registry. Use `definePlugin` from `@jsonbloom/core` for recognition and formatting. Use `defineVuePlugin` from `@jsonbloom/vue` to bundle the same hooks with components. Plain plugin objects still work.

```vue
<script setup lang="ts">
import type { NodeProps } from '@jsonbloom/vue'
import { defineVuePlugin, JsonBloom } from '@jsonbloom/vue'
import { h } from 'vue'

const status = defineVuePlugin({
  id: 'status',
  accepts: value => typeof value === 'string',
  detect: ({ key }) => key === 'status',
  format: ({ value }) => String(value).toUpperCase(),
  renderer: ({ node }: NodeProps) => h('strong', node.text),
})
</script>

<template>
  <JsonBloom :data="{ status: 'ready' }" :plugins="[status()]" />
</template>
```

### Resolution order

1. Register user plugins first, followed by the default preset. The first definition of an ID owns all its hooks and views. A same-ID replacement removes the original even when the replacement declines a value.
2. An entry with `disabled: true` excludes that ID from both groups regardless of order. A toggle with `disabled: false` leaves registration unchanged. Pass `builtins: []` for user plugins only. To select a subset, filter `builtins` from Core or `vueBuiltins` from Vue and pass the result as `builtins`.
3. Apply the most specific matching rule. A named rule bypasses `detect` and still checks `types` and `accepts`. A false rule, missing plugin or rejected shape leaves the node unclassified.
4. Otherwise, evaluate eligible detectors. Within each group the highest positive score wins, with ties going to the first registered plugin. Only the winner formats `node.text`. The original data remains available as `node.value`.

Use `createPluginRegistry(options)` for standalone `get(id)` and `resolve(context)` calls. An inspector exposes `getPlugin(id)`. The selected ID is available as `node.pluginId`, while `node.kind` falls back to the JSON type.

### Native views

| Hook | Behavior |
| --- | --- |
| `renderer` | Adds a component beside the JSON literal or supplies the table cell. An explicit `renderers[id]` takes precedence. |
| `valueView` | Renders a scalar with props `{ node, text }`. The tree supplies escaped JSON syntax and tables supply formatted text. |
| `panel`, `icon` | Adds a preview toggle to the branch. The panel mounts when opened. The icon is optional. |
| `inline(node)`, `itemView` | Lays out scalar arrays inline when all items fit the current render limit. The optional item component receives each child node. |

Components other than icons and `valueView` receive `{ node }`. Use the exported `NodeProps` and `ValueProps` types for functional components.

## Verification

Build all workspace packages before running the SSR and plugin tests. Browser tests use Playwright Core on a temporary localhost port. Set `CHROME` to an existing Chromium executable or install the matching browser with `pnpm exec playwright-core install chromium`.

```sh
pnpm build
pnpm test
pnpm run bench
pnpm typecheck
pnpm lint
pnpm build:play
pnpm test:browser
```

The benchmark measures first inspection, column inference, the median of 25 repeated reads and 100 overlapping table windows for 10,000, 100,000 and 1,000,000 rows. It excludes browser layout and paint. CI checks the cache and row results and reports timings without enforcing hardware-dependent thresholds.

Use `TEST_DEV=1 pnpm test:browser` to test the development server. Keep `@ui-sdk/core` external in all package builds so the primitive and the adapters share one runtime store.

## Display options

`showLineNumbers` defaults to false. It numbers visible JSON lines, skipping wrapped continuations and preview panels. Folding a node renumbers the following lines.

`tableMaxHeight` sets the table viewport height limit in pixels, including its sticky header. The default is 360 and the minimum is 80. The table mounts only the visible range plus overscan. Rows are 40px high. Keep custom table cells on one line.

`expandDepth` controls the initial open depth. Level zero is the root. Without a value, the root, first-level objects and compact lists open automatically. Each expanded branch starts with up to 30 children and loads 30 more per click.

### Shared styles

Vue and React accept `theme="light"` (Daybreak) or `theme="dark"` (Starfield) from [Cosmofi](https://cosmofi.iki.moe/). Omit `theme` to inherit the CSS `color-scheme`. Set `color-scheme: light dark` on the page to follow the system.

Override individual colors on the viewer or an ancestor. These are the Daybreak defaults.

```css
.inspector {
  --jb-accent: #696685;
  --jb-surface: #f2f2f0;
  --jb-foreground: #535248;
  --jb-key: #535248;
  --jb-string: #6a7038;
  --jb-number: #8d6135;
}
```

## Playground and API reference

Open [Docs](https://json.zyyv.dev/docs) to search viewer options and plugin factories. The playground shell uses Vue. **Renderer** switches the live viewer between the Vue and React packages. **Get code** generates a matching component and installation command. React uses the Vue-based custom element for the optional code plugin.

The example selector includes an API response, repository metadata, an AI response, design tokens, 10,000 rows and each plugin. **Raw** shows line numbers, highlights JSON and provides **Format JSON** and **Go to error**. Very long lines over 20,000 characters use plain text.

Viewer preferences persist locally. **Share** includes the selected preset and settings. Only **Include current JSON** adds the document to the URL fragment. Anyone with the link can read it. Keep private data out of links. Links longer than 16,000 characters cannot be copied from the dialog.

Set `defaultPreview` to true to open the preview panels of direct children of the root. The default is false.

## Release with bumpp and npm OIDC

1. Merge `.github/workflows/publish.yml` into `main` in `zyyv/JsonBloom`. Use a GitHub-hosted runner. Configure each package on npm with the GitHub Actions trusted publisher `zyyv/JsonBloom`, workflow filename `publish.yml`, publish permission and no environment. See [npm trusted publishers](https://docs.npmjs.com/trusted-publishers/).
2. Alternatively, with npm CLI supporting `npm trust github`, sign in as a package maintainer and run `pnpm run release:trust` for the initial bindings. Review existing publishers first. Register unpublished packages first. For the six plugin packages, inspect the initial tarballs with `pnpm --filter './packages/plugin-*' publish --dry-run --access public --tag next`. Only when ready to publish, repeat without `--dry-run` from a clean main branch using a signed-in maintainer account. Bind publishers just before the first tagged release. npm requires a successful publish within two days of creating a binding.
3. Run `pnpm build` and `pnpm run release:check` to verify versions, packed manifests and entry points without publishing.
4. From a clean, up-to-date `main`, run `pnpm run release` and select a version. bumpp updates the root and all ten library manifests together, commits, tags and pushes. The playground stays private.
5. The tag workflow verifies the commit belongs to main and checks that the tag matches the packages. Only the publish job can request an OIDC token. npm publishes the verified tarballs with provenance using latest for stable versions and next for prereleases. Rerunning skips existing versions. No npm token secret is needed.

After building packages and the playground, run `pnpm run size` for gzip budgets and `pnpm run test:visual` for light and dark screenshots. Review changes in `visual-diffs/` before intentionally updating baselines with `pnpm run test:visual --update`. Run `pnpm run test:frameworks` to install Next 16 and Nuxt 4 in a temporary project and verify server-rendered HTML against the packed libraries.
