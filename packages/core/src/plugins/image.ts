import type { Plugin } from '../registry.js'
import { isLink } from './url.js'

export const image = {
  id: 'image',
  types: ['string'],
  name: 'image',
  accepts: isLink,
  detect: ({ key, value }) => /\.(?:avif|webp|gif|png|jpe?g|svg)$/i.test(new URL(String(value)).pathname)
    ? 95
    : /^(?:image|avatar|cover|thumbnail)$/i.test(String(key))
      ? 80
      : false,
} as const satisfies Plugin
