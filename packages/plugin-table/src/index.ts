import type { ScrollPanel } from '@jsonbloom/ui'
import { defineViewPlugin } from '@jsonbloom/ui'
import { table } from './detect'
import { renderTable, tableOffset } from './table'
import './style.css'

export { rowWindow, type TableColumn, tableColumns, tableRows } from './rows'
export { tableOffset } from './table'

const scrollPanel: ScrollPanel = {
  height: props => Math.max(80, props.tableMaxHeight ?? 360),
  offset: tableOffset,
  render: renderTable,
}

export const tablePlugin = defineViewPlugin({
  ...table,
  iconKey: 'table',
  scrollPanel,
})
