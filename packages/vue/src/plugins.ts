import type { JsonNode } from '@jsonbloom/core'
import type { ViewPlugin } from '@jsonbloom/ui'
import type { Component } from 'vue'
import { builtins, definePlugin } from '@jsonbloom/core'

export interface NodeProps {
  node: JsonNode
}
export interface ValueProps extends NodeProps {
  text: string
}
interface Views extends Pick<ViewPlugin<string | Component>, 'icon'> {
  renderer?: Component<NodeProps>
  valueView?: Component<ValueProps>
  panel?: Component<NodeProps>
  inline?: (node: JsonNode) => boolean
  itemView?: Component<NodeProps>
}
export type VuePlugin = ViewPlugin<string | Component> & Views

export function defineVuePlugin<const T extends VuePlugin>(plugin: T) {
  return definePlugin(plugin)
}

// Keep the public preset and the shared renderer on the same plugin identities.
export const vueBuiltins: readonly VuePlugin[] = builtins
