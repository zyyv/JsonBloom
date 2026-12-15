import type { Context, Options } from './registry.js'
import { createPluginRegistry } from './registry.js'

export * from './plugins/index.js'
export * from './registry.js'

export interface JsonNode extends Context {
  pluginName?: string
  kind: string
  text: string
  count: number
  children: (offset?: number, limit?: number) => JsonNode[]
}

export function createInspector(options: Options = {}) {
  const registry = createPluginRegistry(options)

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
    const plugin = registry.resolve(ctx)
    const keys = type === 'object'
      ? Object.keys(value as object)
      : []
    const count = array ? value.length : keys.length
    return {
      ...ctx,
      pluginName: plugin?.name,
      kind: plugin?.name ?? type,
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
          return visit((value as Record<string, unknown>)[childKey], childKey, ctx)
        })
      },
    }
  }
  const inspect = (value: unknown) => visit(value, null, null)
  return Object.assign(inspect, { getPlugin: registry.get })
}

// JSON object insertion order can differ between rows of the same table.
export function tableRows(records: JsonNode[], keys = Object.keys(records[0]?.value as object ?? {})) {
  return records.map((record) => {
    const cells = new Map(record.children().map(cell => [cell.key, cell]))
    return keys.map(key => cells.get(key)!)
  })
}

// Keep three extra rows mounted on either side while the viewport moves.
export function rowWindow(count: number, scrollTop: number, height: number, rowHeight: number) {
  const size = Math.ceil(height / rowHeight) + 1
  const first = Math.max(0, Math.min(Math.floor(scrollTop / rowHeight), count - size))
  const start = Math.max(0, first - 3)
  const end = Math.min(count, first + size + 3)
  return {
    start,
    end,
    before: start * rowHeight,
    after: (count - end) * rowHeight,
  }
}
