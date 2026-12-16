import type { PluginOptions } from './define-plugin.js'
import { builtins } from './plugins/index.js'

export interface Context {
  key: string | number | null
  path: (string | number)[]
  value: unknown
  parent: Context | null
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'null'
}
export interface DetectionResult {
  score: number
  meta?: Record<string, unknown>
}
export type Plugin = ({ id: string, name?: string } | { id?: undefined, name: string }) & {
  types?: readonly Context['type'][]
  detect: (ctx: Context) => number | boolean | DetectionResult
  accepts?: (value: unknown) => boolean
  kind?: (ctx: Context) => string
  format?: (ctx: Context) => string
}
export function pluginId(plugin: Plugin) {
  return plugin.id ?? plugin.name
}

export type PluginEntry<T extends Plugin = Plugin>
  = | (T & PluginOptions)
    | { id: string, disabled: boolean, detect?: never }

export interface Options {
  plugins?: readonly PluginEntry[]
  builtins?: readonly (Plugin & PluginOptions)[]
  rules?: Record<string, string | false>
}

const builtinPlugins = new Set<Plugin>(builtins)

export function createPluginRegistry(options: Options = {}) {
  const plugins = new Map<string, Plugin>()
  const disabled = new Set<string>()
  const candidates: Plugin[] = []
  const selected: Plugin[] = []
  for (const entry of options.plugins ?? []) {
    if (entry.disabled) {
      disabled.add(entry.id ?? entry.name)
    }
    else if (entry.detect) {
      const group = builtinPlugins.has(entry)
        ? selected
        : candidates
      group.push(entry)
    }
  }
  function register(group: readonly Plugin[]) {
    const active: Plugin[] = []
    for (const plugin of group) {
      const id = pluginId(plugin)
      if (disabled.has(id) || plugins.has(id))
        continue
      plugins.set(id, plugin)
      active.push(plugin)
    }
    return active
  }
  const userPlugins = register(candidates)
  const preset = register([
    ...selected,
    ...(options.builtins ?? builtins).filter(plugin => !plugin.disabled),
  ])
  const rules = Object.entries(options.rules ?? {}).map(([pattern, id]) => ({
    parts: pattern.split('.'),
    id,
  })).sort((a, b) => a.parts.filter(k => k === '*').length - b.parts.filter(k => k === '*').length)

  function resolveDetailed(ctx: Context) {
    const rule = rules.find(({ parts }) => parts.length === ctx.path.length && parts.every((k, i) => k === '*' || k === String(ctx.path[i])))
    if (rule) {
      const forced = rule.id === false
        ? undefined
        : plugins.get(rule.id)
      if (!forced || (forced.types && !forced.types.includes(ctx.type)) || (forced.accepts && !forced.accepts(ctx.value)))
        return
      return { plugin: forced, meta: undefined }
    }

    return match(userPlugins, ctx) ?? match(preset, ctx)
  }

  function match(group: readonly Plugin[], ctx: Context) {
    let winner: { plugin: Plugin, meta?: DetectionResult['meta'] } | undefined
    let best = 0
    for (const plugin of group) {
      if (plugin.types && !plugin.types.includes(ctx.type))
        continue
      if (plugin.accepts && !plugin.accepts(ctx.value))
        continue
      const result = plugin.detect(ctx)
      const detection = typeof result === 'object'
        ? result
        : undefined
      const score = detection?.score ?? (result === true
        ? 100
        : Number(result))
      if (score > best) {
        best = score
        winner = { plugin, meta: detection?.meta }
      }
    }
    return winner
  }

  return {
    resolveDetailed,
    resolve: (ctx: Context) => resolveDetailed(ctx)?.plugin,
    get: (id: string) => plugins.get(id),
  }
}
