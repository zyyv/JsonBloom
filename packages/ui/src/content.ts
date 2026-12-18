import type { Model } from './model'

export type ContentTag = 'span' | 'p' | 'strong' | 'em' | 'code' | 'pre' | 'blockquote' | 'ul' | 'ol' | 'li'
  | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'br' | 'hr' | 'article' | 'img'

export interface ContentElement {
  tag: ContentTag
  children?: (ContentElement | string)[]
  src?: string
  alt?: string
  start?: number
}

export type PanelContent = ({ tree: Model } | { element: ContentElement }) & { copy?: string }

export function renderContent<T>(element: ContentElement, create: (tag: ContentTag, props: Record<string, unknown>, children: (T | string)[]) => T, key = 0): T {
  const { tag, children = [], ...props } = element
  return create(tag, { ...props, key }, children.map((child, i) => typeof child === 'string'
    ? child
    : renderContent(child, create, i)))
}
