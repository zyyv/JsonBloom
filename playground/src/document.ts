import type { JsonNode } from '@superjson/core'

export function jsonPath(path: JsonNode['path']) {
  return `$${path.map(key => typeof key === 'number'
    ? `[${key}]`
    : /^[A-Z_$][\w$]*$/i.test(key)
      ? `.${key}`
      : `[${JSON.stringify(key)}]`).join('')}`
}

// Some engines include only the offending token and an excerpt.
// Walk the JSON grammar only on failures without a native position.
function errorOffset(source: string) {
  // eslint-disable-next-line no-control-regex -- JSON strings cannot contain unescaped control characters.
  const token = /"(?:[^\x00-\x1F"\\]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/y
  const stack = ['value']
  let index = 0
  while (index < source.length) {
    if (/[ \r\n\t]/.test(source[index])) {
      index++
      continue
    }
    token.lastIndex = index
    const text = token.exec(source)?.[0]
    const expected = stack.pop()
    if (!text || !expected)
      return index
    if (expected === 'object' || expected === 'array') {
      if (text === ',') {
        stack.push(expected, expected === 'object'
          ? 'key'
          : 'value')
      }
      else if (text !== (expected === 'object'
        ? '}'
        : ']')) {
        return index
      }
    }
    else if (expected === 'key') {
      if (!text.startsWith('"'))
        return index
      stack.push('value', ':')
    }
    else if (expected === ':') {
      if (text !== ':')
        return index
    }
    else if (text === '{' || text === '[') {
      const object = text === '{'
      index = token.lastIndex
      while (index < source.length && /[ \t\r\n]/.test(source[index]))
        index++
      if (source[index] === (object ? '}' : ']'))
        index++
      else if (object)
        stack.push('object', 'key')
      else
        stack.push('array', 'value')
      continue
    }
    else if (['}', ']', ',', ':'].includes(text)) {
      return index
    }
    index = token.lastIndex
  }
  return index
}

export function errorLocation(source: string, error: unknown) {
  const message = error instanceof Error
    ? error.message
    : ''
  const location = message.match(/line (\d+) column (\d+)/i)
  if (location)
    return `Line ${location[1]}, column ${location[2]}`
  const position = message.match(/position (\d+)/i)
  const lines = source.slice(0, position
    ? Number(position[1])
    : errorOffset(source)).split(/\r\n?|\n/)
  return `Line ${lines.length}, column ${lines.at(-1)!.length + 1}`
}

// Use an explicit stack and yield periodically so edits can cancel a long search.
export function* searchDocument(root: unknown, query: string) {
  const needle = query.toLowerCase()
  function frame(value: unknown) {
    const keys = Array.isArray(value)
      ? undefined
      : Object.keys(value as object)
    return {
      value: value as Record<string, unknown>,
      keys,
      count: keys?.length ?? (value as unknown[]).length,
      index: 0,
    }
  }
  const matches = (value: unknown) => String(value).toLowerCase().includes(needle)
  if (root === null || typeof root !== 'object') {
    if (matches(root))
      yield []
    return
  }
  const stack = [
    frame(root),
  ]
  let visited = 0
  while (stack.length) {
    const parent = stack.at(-1)!
    if (parent.index === parent.count) {
      stack.pop()
      continue
    }
    const index = parent.index++
    const key = parent.keys?.[index]
    const value = parent.value[key ?? index]
    const group = value !== null && typeof value === 'object'
    if ((key !== undefined && matches(key)) || (!group && matches(value)))
      yield stack.map(item => item.index - 1)
    if (group)
      stack.push(frame(value))
    if (++visited % 5000 === 0)
      yield undefined
  }
}
