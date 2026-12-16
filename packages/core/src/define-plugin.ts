import type { Plugin } from './registry.js'

export interface PluginOptions {
  disabled?: boolean
}

export function definePlugin<const T extends Plugin>(plugin: T) {
  return (options?: PluginOptions): T & PluginOptions => options?.disabled
    ? { ...plugin, disabled: true }
    : plugin
}
