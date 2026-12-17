import type { Context, Options } from './registry.js'
import { createPluginRegistry, pluginId } from './registry.js'

export * from './define-plugin.js'
export * from './plugins/index.js'
export * from './registry.js'

export interface JsonNode extends Context {
  meta?: Record<string, unknown>
  pluginId?: string
  /** @deprecated Use pluginId. */
  pluginName?: string
  kind: string
  text: string
  count: number
  children: (offset?: number, limit?: number) => JsonNode[]
}

export function createInspector(options: Options = {}) {
  const registry = createPluginRegistry(options)

  function inspect(input: unknown) {
    // Retain a bounded working set per document, including collapsed large arrays.
    const cache = new Map<string, JsonNode>()
    let sequence = 0
    function visit(value: unknown, key: Context['key'], parent: Context | null): JsonNode {
      const array = Array.isArray(value)
      const type = (value === null
        ? 'null'
        : array
          ? 'array'
          : typeof value) as Context['type']
      const ctx: Context = {
        key,
        value,
        type,
        parent,
        path: parent && key !== null
          ? [...parent.path, key]
          : [],
      }
      const match = registry.resolveDetailed(ctx)
      const plugin = match?.plugin
      const id = plugin && pluginId(plugin)
      const keys = type === 'object'
        ? Object.keys(value as object)
        : []
      const count = array ? value.length : keys.length
      const serial = sequence++
      return {
        ...ctx,
        meta: match?.meta,
        pluginId: id,
        pluginName: id,
        kind: plugin?.kind?.(ctx) ?? id ?? type,
        count,
        text: plugin?.format?.(ctx) ?? (type === 'object' || array
          ? String(count)
          : String(value)),
        children(offset = 0, limit = count) {
          return Array.from({
            length: Math.min(count - offset, limit),
          }, (_, i) => {
            const childKey = array
              ? offset + i
              : keys[offset + i]
            const cacheKey = `${String(serial)}/${offset + i}`
            const cached = cache.get(cacheKey)
            if (cached) {
              cache.delete(cacheKey)
              cache.set(cacheKey, cached)
              return cached
            }
            const child = visit((value as Record<string, unknown>)[childKey], childKey, ctx)
            if (cache.size >= 4096)
              cache.delete(cache.keys().next().value!)
            cache.set(cacheKey, child)
            return child
          })
        },
      }
    }
    return visit(input, null, null)
  }
  return Object.assign(inspect, { getPlugin: registry.get })
}
