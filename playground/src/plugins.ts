import { defineViewPlugin, icons } from '@superjson/ui'

const icon = defineViewPlugin({
  id: 'icon',
  detect: ({ key, value }) => key === 'icon' && typeof value === 'string' && Object.hasOwn(icons, value),
  annotate: ({ text }) => ({ text: '', icon: icons[text as keyof typeof icons] }),
})

const status = defineViewPlugin({
  id: 'status',
  icon: icons.status,
  detect: ({ key, type }) => key === 'status' && type === 'string',
  annotate: ({ text }) => ({
    text,
    tone: text === 'Active'
      ? 'success'
      : text === 'Pending'
        ? 'warning'
        : 'neutral',
  }),
})

export const plugins = [
  icon(),
  status(),
]
