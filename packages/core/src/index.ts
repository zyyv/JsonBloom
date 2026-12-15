import { builtins } from './visuals.js'

export * from './visuals.js'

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
  plugins?: Plugin[]
  rules?: Record<string, string | false>
  disabled?: string[]
}
export interface JsonNode extends Context {
  kind: string
  text: string
  count: number
  children: (offset?: number, limit?: number) => JsonNode[]
}

export function createInspector(options: Options = {}) {
  const plugins = [
    ...options.plugins ?? [],
    ...builtins,
  ].filter(p => !options.disabled?.includes(p.name))
  const rules = Object.entries(options.rules ?? {}).map(([pattern, name]) => ({
    parts: pattern.split('.'),
    name,
  })).sort((a, b) => a.parts.filter(k => k === '*').length - b.parts.filter(k => k === '*').length)

  function resolve(ctx: Context) {
    const rule = rules.find(({ parts }) => parts.length === ctx.path.length && parts.every((k, i) => k === '*' || k === String(ctx.path[i])))
    let winner: Plugin | undefined
    let best = 0
    for (const plugin of plugins) {
      if (rule && rule.name !== plugin.name)
        continue
      if (plugin.accepts && !plugin.accepts(ctx.value))
        continue
      if (rule)
        return plugin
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
    const plugin = resolve(ctx)
    const keys = type === 'object'
      ? Object.keys(value as object)
      : []
    const count = array ? value.length : keys.length
    return {
      ...ctx,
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
  return (value: unknown) => visit(value, null, null)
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
