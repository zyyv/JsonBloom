/** @jsxImportSource @sekiso/core */
import type { JsonNode } from '@superjson/core'
import type { BranchState, Model } from './model'
import type { Parts } from './view'
import { Outlet } from '@sekiso/core/view'
import { codeParser, formatCode } from './code'
import { resolveIcon } from './icons'

export function renderSnippet(model: Model, node: JsonNode, refresh: () => void, s: Parts) {
  const path = JSON.stringify(node.path)
  const state = model.states.get(path) ?? {}
  function change(next: BranchState) {
    model.states.set(path, {
      ...model.states.get(path),
      ...next,
    })
    refresh()
  }
  const parser = codeParser(node)
  const visible = state.formatStatus === 'visible'
  const content = visible ? state.formatted! : node.text
  const action = visible ? 'origin' : 'format'
  const title = visible
    ? 'Origin'
    : state.formatStatus === 'pending'
      ? 'Formatting…'
      : state.formatStatus === 'failed'
        ? 'Format failed. Retry'
        : 'Format'
  async function toggleFormat() {
    if (!parser || model.states.get(path)?.formatStatus === 'pending')
      return
    if (state.formatted !== undefined) {
      change({
        formatStatus: visible ? undefined : 'visible',
        copy: undefined,
      })
      return
    }
    change({ formatStatus: 'pending' })
    try {
      const formatted = await formatCode(node.text, parser)
      change({ formatted, formatStatus: 'visible', copy: undefined })
    }
    catch {
      change({ formatStatus: 'failed' })
    }
  }
  const status = state.copy?.status
  const icon = status === 'copied'
    ? 'check'
    : status === 'failed'
      ? 'failed'
      : 'copy'
  const label = status === 'copied'
    ? 'Copied'
    : status === 'failed'
      ? 'Copy failed'
      : 'Copy'
  async function copy() {
    const request: NonNullable<typeof state.copy> = { status: 'pending' }
    change({ copy: request })
    try {
      await navigator.clipboard.writeText(content)
      request.status = 'copied'
    }
    catch {
      request.status = 'failed'
    }
    if (model.states.get(path)?.copy !== request)
      return
    refresh()
    setTimeout(() => {
      if (model.states.get(path)?.copy === request)
        change({ copy: undefined })
    }, 1600)
  }
  return (
    <s.Snippet>
      <s.Actions>
        {parser && (
          <Outlet
            name="button"
            action={action}
            title={title}
            icon={resolveIcon(model.props.icon, state.formatStatus === 'failed'
              ? 'failed'
              : action)}
            run={toggleFormat}
          />
        )}
        <Outlet name="button" action={icon} title={label} icon={resolveIcon(model.props.icon, icon)} run={copy} />
      </s.Actions>
      <s.Pre><s.Code>{content}</s.Code></s.Pre>
    </s.Snippet>
  )
}
