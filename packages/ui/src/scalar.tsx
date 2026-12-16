/** @jsxImportSource @sekiso/core */

import type { KNode } from '@sekiso/core/view'
import type { JsonNode } from '@superjson/core'
import type { Model } from './model'
import type { Parts } from './view'
import { Outlet } from '@sekiso/core/view'
import { colorPaint } from '@superjson/core'

export function createScalar(model: Model, s: Parts) {
  function extra(node: JsonNode) {
    const component = model.renderer(node)
    if (component)
      return <Outlet name="native" component={component} node={node} />
    const badge = model.plugin(node)?.annotate?.(node)
    if (badge) {
      const icon = badge.icon ?? model.plugin(node)?.icon
      return (
        <s.Badge data={{ tone: badge.tone }}>
          {!!icon && <Outlet name="icon" icon={icon} />}
          {badge.text}
        </s.Badge>
      )
    }
    if (model.builtin(node) === 'timestamp')
      return <s.Hint>{node.text}</s.Hint>
  }

  function scalar(node: JsonNode, literal: boolean, item?: unknown): KNode {
    const text = literal
      ? JSON.stringify(node.value)
      : node.text
    if (item)
      return <Outlet name="native" component={item} node={node} />
    const component = model.plugin(node)?.valueView
    const kind = model.builtin(node)
    const hint = extra(node)
    if (!literal && hint)
      return hint
    function content() {
      if (component)
        return <Outlet name="native" component={component} node={node} text={text} />
      if (kind === 'image' || kind === 'url' || kind === 'email')
        return <Outlet name="link" node={node} text={text} kind={kind} />
      if (kind === 'color') {
        if (model.paletteEnabled)
          return <Outlet name="color" node={node} text={text} />
        return (
          <s.String>
            <s.Swatch vars={{
              paint: colorPaint(node.text),
            }}
            />
            {text}
          </s.String>
        )
      }
      if (node.type === 'number')
        return <s.Number>{text}</s.Number>
      if (node.type === 'boolean')
        return <s.Boolean>{text}</s.Boolean>
      if (node.type === 'null')
        return <s.Null>{text}</s.Null>
      return <s.String>{text}</s.String>
    }
    return (
      <>
        {content()}
        {hint}
      </>
    )
  }

  return { scalar, extra }
}
