import { defineViewPlugin } from '@jsonbloom/ui'
import { icons } from './icons.js'

export { icons }

export const iconPlugin = defineViewPlugin({
  id: 'icon',
  detect: ({ key, value }) => key === 'icon' && typeof value === 'string' && Object.hasOwn(icons, value),
  annotate: ({ text }) => ({ text: '', icon: icons[text as keyof typeof icons] }),
})
