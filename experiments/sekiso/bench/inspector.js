import { createInspector as createCoreInspector } from '../../../packages/core/src/index'
import { table } from '../../../packages/plugin-table/src/detect'

export function createInspector() {
  return createCoreInspector({
    plugins: [table],
  })
}
