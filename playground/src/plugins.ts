import { base64Plugin } from '@jsonbloom/plugin-base64'
import { codePlugin } from '@jsonbloom/plugin-code'
import { iconPlugin } from '@jsonbloom/plugin-icon'
import { jsonStringPlugin } from '@jsonbloom/plugin-json-string'
import { markdownPlugin } from '@jsonbloom/plugin-markdown'
import { tablePlugin } from '@jsonbloom/plugin-table'
import { status } from './status'
import '@jsonbloom/plugin-code/style.css'
import '@jsonbloom/plugin-table/style.css'

export const code = codePlugin()

export const plugins = [
  iconPlugin(),
  status(),
  jsonStringPlugin(),
  base64Plugin(),
  markdownPlugin(),
  code,
  tablePlugin(),
]
