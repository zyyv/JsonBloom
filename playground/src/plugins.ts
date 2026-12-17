import { codePlugin } from '@jsonbloom/plugin-code'
import { iconPlugin, icons } from '@jsonbloom/plugin-icon'
import { tablePlugin } from '@jsonbloom/plugin-table'
import { defineViewPlugin } from '@jsonbloom/ui'
import '@jsonbloom/plugin-code/style.css'
import '@jsonbloom/plugin-table/style.css'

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

export const code = codePlugin()

export const plugins = [
  iconPlugin(),
  status(),
  code,
  tablePlugin(),
]
