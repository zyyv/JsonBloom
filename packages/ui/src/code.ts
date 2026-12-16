import type { JsonNode } from '@superjson/core'
import { codeLanguage } from '@superjson/core'

const parsers = {
  JavaScript: 'babel',
  TypeScript: 'typescript',
  JSON: 'json',
  HTML: 'html',
  CSS: 'css',
  Markdown: 'markdown',
  YAML: 'yaml',
} as const

export function codeParser(node: JsonNode) {
  if (node.text.length > 100_000)
    return
  const language = typeof node.meta?.language === 'string'
    ? node.meta.language
    : codeLanguage(node)
  if (language && Object.hasOwn(parsers, language))
    return parsers[language as keyof typeof parsers]
}

type Parser = typeof parsers[keyof typeof parsers]

function loadPlugins(parser: Parser) {
  switch (parser) {
    case 'html': return Promise.all([import('prettier/plugins/html')])
    case 'css': return Promise.all([import('prettier/plugins/postcss')])
    case 'markdown': return Promise.all([import('prettier/plugins/markdown')])
    case 'yaml': return Promise.all([import('prettier/plugins/yaml')])
    case 'typescript': return Promise.all([import('prettier/plugins/typescript'), import('prettier/plugins/estree')])
    default: return Promise.all([import('prettier/plugins/babel'), import('prettier/plugins/estree')])
  }
}

export async function formatCode(source: string, parser: Parser) {
  const [{ format }, plugins] = await Promise.all([
    import('prettier/standalone'),
    loadPlugins(parser),
  ])
  return (await format(source, { parser, plugins })).trimEnd()
}
