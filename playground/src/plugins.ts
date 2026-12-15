import { defineViewPlugin, icons } from '@superjson/ui'

export const plugins = [
  defineViewPlugin({
    name: 'icon',
    detect: ({ key, value }) => key === 'icon' && typeof value === 'string' && Object.hasOwn(icons, value),
    annotate: ({ text }) => ({ text: '', icon: icons[text as keyof typeof icons] }),
  }),
  defineViewPlugin({
    name: 'status',
    icon: 'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z',
    detect: ({ key, type }) => key === 'status' && type === 'string',
    annotate: ({ text }) => ({
      text,
      tone: text === 'Active'
        ? 'success'
        : text === 'Pending'
          ? 'warning'
          : 'neutral',
    }),
  }),
]
