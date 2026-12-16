import { createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'

const themes = { light: 'vitesse-light', dark: 'vitesse-dark' }
const highlighter = createHighlighterCore({
  engine: createJavaScriptRegexEngine(),
  themes: [import('shiki/themes/vitesse-light.mjs'), import('shiki/themes/vitesse-dark.mjs')],
})

const languages = {
  c: () => import('shiki/langs/c.mjs'),
  clojure: () => import('shiki/langs/clojure.mjs'),
  cpp: () => import('shiki/langs/cpp.mjs'),
  csharp: () => import('shiki/langs/csharp.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  dart: () => import('shiki/langs/dart.mjs'),
  docker: () => import('shiki/langs/docker.mjs'),
  elixir: () => import('shiki/langs/elixir.mjs'),
  go: () => import('shiki/langs/go.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  java: () => import('shiki/langs/java.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'),
  julia: () => import('shiki/langs/julia.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  kotlin: () => import('shiki/langs/kotlin.mjs'),
  lua: () => import('shiki/langs/lua.mjs'),
  markdown: () => import('shiki/langs/markdown.mjs'),
  pascal: () => import('shiki/langs/pascal.mjs'),
  php: () => import('shiki/langs/php.mjs'),
  python: () => import('shiki/langs/python.mjs'),
  ruby: () => import('shiki/langs/ruby.mjs'),
  rust: () => import('shiki/langs/rust.mjs'),
  sql: () => import('shiki/langs/sql.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  vue: () => import('shiki/langs/vue.mjs'),
}

export async function highlight(source: string, language: string) {
  const id = language === 'C++'
    ? 'cpp'
    : language === 'C#'
      ? 'csharp'
      : language === 'Dockerfile'
        ? 'docker'
        : language.toLowerCase()
  if (!Object.hasOwn(languages, id))
    return
  const lang = id as keyof typeof languages
  const shiki = await highlighter
  if (!shiki.getLoadedLanguages().includes(lang))
    await shiki.loadLanguage(languages[lang]())
  const { tokens } = shiki.codeToTokens(source, { lang, themes })
  // Keep the original line endings, including CRLF and trailing blank lines.
  const parts: { text: string, color?: string }[] = []
  let offset = 0
  for (const line of tokens) {
    for (const token of line) {
      if (token.offset > offset) {
        parts.push({
          text: source.slice(offset, token.offset),
        })
      }
      const style = token.htmlStyle
      parts.push({
        text: token.content,
        color: style && `light-dark(${style.color}, ${style['--shiki-dark']})`,
      })
      offset = token.offset + token.content.length
    }
  }
  if (offset < source.length) {
    parts.push({
      text: source.slice(offset),
    })
  }
  return parts
}
