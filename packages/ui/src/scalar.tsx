/** @jsxImportSource @sekiso/core */

import type { JsonNode } from '@jsonbloom/core'
import type { KNode } from '@sekiso/core/view'
import type { Model } from './model'
import type { Parts } from './view'
import { Outlet } from '@sekiso/core/view'

export function createScalar(model: Model, s: Parts) {
  function BooleanToggle(node: JsonNode, text: string) {
    const run = () => {
      const change = model.toggleBoolean(node)
      if (change)
        model.props.onChange?.(change)
    }
    return (
      <s.Boolean>
        <Outlet name="button" action="boolean-toggle" title={`Toggle ${node.path.join('.') || 'root'}`} pressed={node.value} text={text} run={run} />
      </s.Boolean>
    )
  }

  function extra(node: JsonNode, literal = true) {
    const component = model.renderer(node)
    if (component)
      return <Outlet name="native" component={component} node={node} />
    const badge = model.plugin(node)?.annotate?.(node)
    if (badge?.image) {
      return (
        <>
          {!literal && <s.String>{node.text}</s.String>}
          <Outlet name="annotationImage" src={badge.image} />
        </>
      )
    }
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
    const hint = extra(node, literal)
    if (!literal && hint)
      return hint
    function content() {
      if (component)
        return <Outlet name="native" component={component} node={node} text={text} />
      if (kind === 'image' || kind === 'url' || kind === 'email' || kind === 'phone')
        return <Outlet name="link" node={node} text={text} kind={kind} />
      if (kind === 'color')
        return <Outlet name="color" node={node} text={text} />
      if (node.type === 'number')
        return <s.Number>{text}</s.Number>
      if (node.type === 'boolean') {
        return model.props.readOnly
          ? <s.Boolean>{text}</s.Boolean>
          : BooleanToggle(node, text)
      }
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
