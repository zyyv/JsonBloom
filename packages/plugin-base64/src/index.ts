import { defineViewPlugin } from '@jsonbloom/ui'

function imageType(bytes: string) {
  if (bytes.startsWith('\x89PNG\r\n\x1A\n'))
    return 'image/png'
  if (bytes.startsWith('\xFF\xD8\xFF'))
    return 'image/jpeg'
  if (bytes.startsWith('GIF87a') || bytes.startsWith('GIF89a'))
    return 'image/gif'
  if (bytes.startsWith('RIFF') && bytes.startsWith('WEBP', 8))
    return 'image/webp'
}

function decode(value: unknown, key: unknown) {
  if (typeof value !== 'string' || value.length > 1_048_576 || value.length < 4)
    return
  const header = /^data:(image\/(?:png|jpeg|gif|webp)|text\/plain)?(?:;charset=utf-8)?;base64,/i.exec(value)
  const encoded = header
    ? value.slice(header[0].length)
    : value
  const named = /(?:base64|b64)$/i.test(String(key))
  if (!header && !named && encoded.length < 8)
    return
  if (encoded.length % 4 || !/^[A-Z0-9+/]+={0,2}$/i.test(encoded))
    return
  try {
    const bytes = atob(encoded)
    if (btoa(bytes) !== encoded)
      return
    const mime = header?.[1]?.toLowerCase()
    const image = imageType(bytes)
    if (image && (!mime || mime === image))
      return { src: `data:${image};base64,${encoded}` }
    if (mime && mime !== 'text/plain')
      return
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes, c => c.charCodeAt(0)))
    if (!text.trim() || /[^\t\n\r\P{Cc}]/u.test(text))
      return
    if (!header && !named && !encoded.endsWith('=') && !/[\s\p{P}\P{ASCII}]/u.test(text))
      return
    return { text }
  }
  catch {
    return undefined
  }
}

export const base64Plugin = defineViewPlugin({
  id: 'base64',
  types: ['string'],
  kind: () => 'Base64',
  detect({ value, key }) {
    const meta = decode(value, key)
    return meta
      ? { score: 85, meta }
      : false
  },
  preview(node) {
    const decoded = node.meta ?? decode(node.value, node.key)
    if (typeof decoded?.src === 'string') {
      return {
        element: { tag: 'img', src: decoded.src, alt: 'Decoded Base64 image' },
      }
    }
    const text = typeof decoded?.text === 'string'
      ? decoded.text
      : node.text
    return {
      element: {
        tag: 'pre',
        children: [text],
      },
      copy: text,
    }
  },
})
