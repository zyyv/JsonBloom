import type { Context, Plugin } from '@jsonbloom/core'
import flourite from 'flourite'

export function codeLanguage({ key, value }: Pick<Context, 'key' | 'value'>) {
  const source = String(value).slice(0, 1024).trimStart()
  const named = /^(?:code|sourceCode|snippet|script|html|css|javascript|js|json|typescript|ts|python|sql|yaml|markdown)$/i.test(String(key))
  if (/^<(?:!doctype\s|[a-z][\w-]*(?:\s|\/?>))/i.test(source))
    return 'HTML'
  if (/^\{\s*"|^\[\s*(?:["{[]|-?\d|true|false|null)/.test(source))
    return 'JSON'
  if (/^(?:select\s.+?\sfrom|insert\s+into|update\s+\S+\s+set|delete\s+from|create\s+table)\b/is.test(source))
    return 'SQL'
  if (/^(?:export\s+)?(?:interface\s+\w+|type\s+\w+\s*=|(?:const|let|var)\s+[\w$]+\s*:)/.test(source))
    return 'TypeScript'
  if (/^#{1,6}[ \t]+\S.*\n/.test(source) || /^\x60{3}\w*\n/.test(source))
    return 'Markdown'
  if (/^[.#\w*][^{};=]*\{\s*[\w-]+\s*:/.test(source))
    return 'CSS'
  if (/^(?:from\s+[\w.]+\s+import\s|import\s+[\w.]+\s*\n|(?:async\s+)?def\s+\w+\s*\()/.test(source))
    return 'Python'
  if (/^(?:export\s+)?class\s+\w[^{}]*\{\s*constructor\s*\(/.test(source))
    return 'JavaScript'
  if (/^(?:export\s+)?(?:(?:async\s+)?function[\s*(]|(?:const|let|var)\s+[\w$]+\s*=|import\s+|console\.\w+\()/.test(source)
    || /^(?:async\s+)?(?:\([^)]*\)|[\w$]+)\s*=>/.test(source)) {
    return /\b\w+\s*:\s*(?:string|number|boolean|unknown)\b/.test(source)
      ? 'TypeScript'
      : 'JavaScript'
  }

  // Keep the full detector off the hot path for ordinary JSON strings.
  if (!/[\n;{}()<>]/.test(source) && !(named && /[:=#]/.test(source)))
    return
  const { language, statistics } = flourite(source)
  if (language === 'Typescript')
    return 'TypeScript'
  if (language === 'Javascript')
    return 'JavaScript'
  if (language !== 'Unknown' && statistics[language] >= 3)
    return language
  if (named) {
    return /^[\w$.]+\(/.test(source)
      ? 'JavaScript'
      : 'Code'
  }
}

export const code = {
  id: 'code',
  types: ['string'],
  name: 'code',
  accepts: value => typeof value === 'string',
  detect: (ctx) => {
    const language = codeLanguage(ctx)
    return language
      ? {
          score: 45,
          meta: { language },
        }
      : false
  },
} as const satisfies Plugin
