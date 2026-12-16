import type { Context, Plugin } from '../registry.js'

export function isLink(v: unknown): v is string {
  if (typeof v !== 'string' || !/^https?:\/\//i.test(v))
    return false
  try {
    const url = new URL(v)
    return !url.username && !url.password
  }
  catch { return false }
}

function isEmail(value: unknown) {
  return typeof value === 'string'
    && !/[\uD800-\uDFFF]/u.test(value)
    && /^[^\s@:/?#]+@[^\s.@:/?#]+(?:\.[^\s.@:/?#]+)+$/.test(value)
}

function isPhone(value: unknown) {
  if (typeof value === 'number')
    return Number.isInteger(value) && value >= 1e6 && value < 1e15
  if (typeof value !== 'string')
    return false
  const source = value.trim()
  if (source.length > 48 || !/^(?:tel: *)?(?:\+ *)?(?:\d{1,4}[ .-]?)?(?:\(\d{1,5}\)[ .-]?)?\d+(?:[ .-]\d+)*$/i.test(source))
    return false
  const digits = source.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

function classifyLink({ key, value }: Context) {
  if (isPhone(value)) {
    const explicit = /^(?:tel:|\+)/i.test(String(value).trim())
    const named = /^(?:phone|mobile|tel|telephone|cell)(?:[_-]?number)?$/i.test(String(key))
    return {
      kind: 'phone',
      score: explicit || named
        ? 100
        : 0,
    }
  }
  if (isEmail(value))
    return { kind: 'email', score: 100 }
  if (/\.(?:avif|webp|gif|png|jpe?g|svg)$/i.test(new URL(String(value)).pathname))
    return { kind: 'image', score: 95 }
  if (/^(?:image|avatar|cover|thumbnail)$/i.test(String(key)))
    return { kind: 'image', score: 80 }
  return { kind: 'url', score: 50 }
}

export const url = {
  id: 'url',
  types: ['string', 'number'],
  name: 'url',
  accepts: value => isLink(value) || isEmail(value) || isPhone(value),
  detect: ctx => classifyLink(ctx).score,
  kind: ctx => classifyLink(ctx).kind,
} as const satisfies Plugin
