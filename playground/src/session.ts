import type { Config } from './config'
import { defaults, fonts } from './config'
import { examples } from './examples'
import sample from './sample.json'

export const presets = [
  {
    id: 'sample',
    name: 'Workspace',
    data: {
      ...sample,
      contact: { ...sample.contact, avatar: new URL(sample.contact.avatar, location.origin).href },
      workspace: { ...sample.workspace, website: new URL(sample.workspace.website, location.origin).href, cover: new URL(sample.workspace.cover, location.origin).href },
    },
  },
  {
    id: 'api',
    name: 'API response',
    data: {
      ok: true,
      status: 'Active',
      timestamp: 1735689600,
      users: sample.members.slice(0, 5),
    },
  },
  {
    id: 'github',
    name: 'GitHub repository',
    data: {
      full_name: 'zyyv/JsonBloom',
      html_url: 'https://github.com/zyyv/JsonBloom',
      private: false,
      topics: ['json', 'vue', 'react'],
      weeklyStars: [12, 19, 16, 23, 42],
    },
  },
  {
    id: 'ai',
    name: 'AI response',
    data: {
      role: 'assistant',
      markdown: sample.previews.markdown,
      tool_calls: [
        { name: 'inspect', arguments: sample.previews.payload },
      ],
      usage: { input: 120, output: 54 },
    },
  },
  {
    id: 'tokens',
    name: 'Design tokens',
    data: {
      accent: '#696685',
      colors: sample.colorSpaces,
      spacing: [4, 8, 12, 16, 24],
    },
  },
  {
    id: 'large',
    name: '10,000 rows',
    get data() {
      return {
        records: Array.from({ length: 10000 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}`, active: i % 3 !== 0 })),
      }
    },
  },
]
export const samples = [
  ...presets,
  ...examples,
]
export const storageKey = 'jsonbloom-config-v1'
export function settings(config: Config) {
  return {
    font: fonts.findIndex(font => font.family === config.fontFamily),
    size: config.fontSize,
    lines: config.showLineNumbers,
    height: config.tableMaxHeight,
    depth: config.expandDepth === Infinity
      ? 'all'
      : config.expandDepth,
    disabled: config.plugins.filter(p => p.disabled).map(p => p.id),
  }
}

function restore(value: ReturnType<typeof settings>): Config {
  const { font, size, lines, height, depth, disabled } = value
  const integer = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
  return {
    fontFamily: integer(font, 0, fonts.length - 1)
      ? fonts[font].family
      : defaults.fontFamily,
    fontSize: integer(size, 10, 24)
      ? size
      : defaults.fontSize,
    tableMaxHeight: integer(height, 80, 800)
      ? height
      : defaults.tableMaxHeight,
    showLineNumbers: typeof lines === 'boolean'
      ? lines
      : true,
    expandDepth: depth === 'all'
      ? Infinity
      : typeof depth === 'number' && integer(depth, -1, 5)
        ? depth
        : undefined,
    plugins: [
      ...defaults.plugins,
      ...examples.filter(item => Array.isArray(disabled) && disabled.includes(item.id)).map(({ id }) => ({ id, disabled: true })),
    ],
  }
}
export function initialSession() {
  const preset = samples.find(item => item.id === new URLSearchParams(location.search).get('example')) ?? presets[0]
  let config = defaults
  let warning = ''
  if (location.hash.startsWith('#v1=')) {
    try {
      const shared = JSON.parse(decodeURIComponent(location.hash.slice(4)))
      const source = typeof shared.source === 'string'
        ? shared.source
        : undefined
      if (source !== undefined)
        JSON.parse(source)
      return {
        preset,
        config: restore(shared.settings),
        source,
        react: shared.react === true,
        theme: shared.theme,
        warning,
      }
    }
    catch {
      warning = 'This link is invalid. Showing the original example.'
    }
  }
  try {
    config = restore(JSON.parse(localStorage.getItem(storageKey) || '{}'))
  }
  catch {}
  return {
    preset,
    config,
    warning,
    source: undefined,
    react: false,
    theme: undefined,
  }
}

export function shareLink(preset: string, config: Config, react: boolean, theme: string, source?: string) {
  const url = new URL('/play', location.origin)
  url.searchParams.set('example', preset)
  url.hash = `v1=${encodeURIComponent(JSON.stringify({
    settings: settings(config),
    react,
    theme,
    source,
  }))}`
  return url.href
}
