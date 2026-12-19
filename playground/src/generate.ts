import type { Config } from './config'
import { plugins } from './plugins'
import statusSource from './status.ts?raw'

export const factories: Record<string, string> = {
  'icon': 'iconPlugin',
  'json-string': 'jsonStringPlugin',
  'base64': 'base64Plugin',
  'markdown': 'markdownPlugin',
  'code': 'codePlugin',
  'table': 'tablePlugin',
}

export function generate(framework: string, config: Config, theme: string) {
  const react = framework === 'React'
  const pkg = `@jsonbloom/${framework.toLowerCase()}`
  const disabled = config.plugins.filter(item => item.disabled).map(item => item.id)
  const enabled = plugins.map(item => item.id).filter(id => !disabled.includes(id))
  const status = enabled.includes('status')
  const packages = [pkg, '@jsonbloom/plugin-icon']
  const imports = [
    `import { JsonBloom${status ? ', defineViewPlugin' : ''} } from '${pkg}'`,
    `import '${pkg}/style.css'`,
    `import { icons${enabled.includes('icon')
      ? ', iconPlugin'
      : ''} } from '@jsonbloom/plugin-icon'`,
  ]
  const entries = enabled.map((id) => {
    if (id === 'status' || id === 'icon') {
      return id === 'status'
        ? 'status()'
        : 'iconPlugin()'
    }
    const name = `@jsonbloom/plugin-${id}`
    const factory = factories[id]
    packages.push(name)
    const adapt = id === 'code' && react
    imports.push(`import { ${factory}${adapt ? ', codeProps' : ''} } from '${name}'`)
    if (id === 'table' || id === 'code')
      imports.push(`import '${name}/style.css'`)
    if (adapt) {
      packages.push('vue')
      imports.unshift('import { createElement } from \'react\'', 'import type { ValueProps } from \'@jsonbloom/react\'')
      return '{ ...codePlugin(), valueView: ({ node }: ValueProps) => createElement(\'jb-code\', codeProps(node)) }'
    }
    return `${factory}()`
  })
  for (const id of disabled)
    entries.push(`{ id: '${id}', disabled: true }`)
  const declarations = [
    imports.join('\n'),
    status
      ? statusSource.slice(statusSource.indexOf('const status')).trim()
      : '',
    `const plugins = [\n  ${entries.join(',\n  ')}\n] as const`,
    `const options = {
  icon: icons,
  plugins,
  theme: '${theme}',
  expandDepth: ${config.expandDepth},
  tableMaxHeight: ${config.tableMaxHeight},
  showLineNumbers: ${config.showLineNumbers},
} as const`,
  ].filter(Boolean).join('\n\n')
  const style = `.inspector .jb { font-family: ${config.fontFamily}; font-size: ${config.fontSize}px }`
  const snippet = react
    ? `'use client'

${declarations}

export function Inspector({ data }: { data: unknown }) {
  return (
    <div className="inspector">
      <style>{${JSON.stringify(style)}}</style>
      <JsonBloom data={data} {...options} />
    </div>
  )
}`
    : `<script setup lang="ts">
${declarations}

defineProps<{ data: unknown }>()
</script>

<template>
  <div class="inspector">
    <JsonBloom :data="data" v-bind="options" />
  </div>
</template>

<style>
${style}
</style>`
  return { command: `npm i ${packages.join(' ')}`, snippet }
}
