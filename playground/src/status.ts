import { icons } from '@jsonbloom/plugin-icon'
import { defineViewPlugin } from '@jsonbloom/ui'

export const status = defineViewPlugin({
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
