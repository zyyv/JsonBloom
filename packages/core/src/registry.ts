import { builtins } from './plugins/index.js'

export interface Context {
  key: string | number | null
  path: (string | number)[]
  value: unknown
  parent: Context | null
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'null'
}
export interface Plugin {
  name: string
  detect: (ctx: Context) => number | boolean
  accepts?: (value: unknown) => boolean
  format?: (ctx: Context) => string
}
export interface Options {
  plugins?: readonly Plugin[]
  builtins?: readonly Plugin[]
  rules?: Record<string, string | false>
  disabled?: readonly string[]
}

export function definePlugin<const T extends Plugin>(plugin: T): T {
  return plugin
}

export function createPluginRegistry(options: Options = {}) {
  const plugins = new Map<string, Plugin>()
  const disabled = new Set(options.disabled)
  // Insertion order also breaks score ties. A replacement owns the entire name.
  for (const plugin of [
    ...options.plugins ?? [],
    ...options.builtins ?? builtins,
  ]) {
    if (!disabled.has(plugin.name) && !plugins.has(plugin.name))
      plugins.set(plugin.name, plugin)
  }
  const rules = Object.entries(options.rules ?? {}).map(([pattern, name]) => ({
    parts: pattern.split('.'),
    name,
  })).sort((a, b) => a.parts.filter(k => k === '*').length - b.parts.filter(k => k === '*').length)

  function resolve(ctx: Context) {
    const rule = rules.find(({ parts }) => parts.length === ctx.path.length && parts.every((k, i) => k === '*' || k === String(ctx.path[i])))
    if (rule) {
      const forced = rule.name === false
        ? undefined
        : plugins.get(rule.name)
      return forced?.accepts && !forced.accepts(ctx.value)
        ? undefined
        : forced
    }

    let winner: Plugin | undefined
    let best = 0
    for (const plugin of plugins.values()) {
      if (plugin.accepts && !plugin.accepts(ctx.value))
        continue
      const result = plugin.detect(ctx)
      const score = result === true
        ? 100
        : Number(result)
      if (score > best) {
        best = score
        winner = plugin
      }
    }
    return winner
  }

  return {
    resolve,
    get: (name: string) => plugins.get(name),
  }
}
