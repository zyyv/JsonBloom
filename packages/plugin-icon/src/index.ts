import { matchIconName } from '@iconify/utils/lib/icon/name'
import { defineViewPlugin } from '@jsonbloom/ui'
import { collections } from './collections.js'

export { icons } from './icons.js'

const maxPrefixLength = Math.max(...Array.from(collections, prefix => prefix.length))

function iconUrl(value: string) {
  const body = value.startsWith('i-')
    ? value.slice(2)
    : value
  const colon = body.indexOf(':')
  // Dashed names can start with overlapping prefixes, e.g. mdi and mdi-light.
  let split = colon < 0
    ? body.lastIndexOf('-', maxPrefixLength)
    : colon
  while (split > 0) {
    const prefix = body.slice(0, split)
    if (collections.has(prefix)) {
      const name = body.slice(split + 1)
      if (matchIconName.test(name))
        return `https://api.iconify.design/${prefix}/${name}.svg?color=%23808080`
      return
    }
    if (colon >= 0)
      return
    split = body.lastIndexOf('-', split - 1)
  }
}

export const iconPlugin = defineViewPlugin({
  id: 'icon',
  types: ['string'],
  detect: ({ value }) => typeof value === 'string' && !!iconUrl(value),
  annotate: ({ text }) => {
    const image = iconUrl(text)
    if (image)
      return { text: '', image }
  },
})
