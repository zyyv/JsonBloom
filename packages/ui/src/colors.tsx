/** @jsxImportSource @sekiso/core */

import { colorPaint, describeColor } from '@jsonbloom/core'
import { defineView, input } from '@sekiso/core/view'
import { definePrimitive } from '@ui-sdk/core'

const panel = definePrimitive({
  name: 'colors',
  state: () => ({ selected: 0, message: '', limit: 32 }),
  api: ({ store }) => ({
    select(index: number) {
      store.set({ selected: index, message: '' })
    },
    more() {
      store.set({ limit: store.get().limit + 32 })
    },
    async copy(value: string) {
      try {
        await navigator.clipboard.writeText(value)
        store.set({ message: `Copied ${value}` })
      }
      catch {
        store.set({ message: 'Copy unavailable. Select the value to copy manually.' })
      }
    },
  }),
  slots: slot => ({
    root: slot({}),
    choice: slot<{ index: number, source: string }>({
      props: { index: 'number', source: 'string' },
      attrs: (state, { props }) => ({
        'aria-label': `Inspect ${props.source}`,
        'aria-pressed': String(state.selected === props.index),
        'title': props.source,
      }),
      press: ({ api, props }) => api.select(props.index),
    }),
    copy: slot<{ content: string }>({
      props: { content: 'string' },
      attrs: (_, { props }) => ({ 'aria-label': `Copy ${props.content}`, 'title': `Copy ${props.content}` }),
      press: ({ api, props }) => {
        void api.copy(props.content)
      },
    }),
    more: slot({
      press: ({ api }) => api.more(),
    }),
    status: slot({
      attrs: () => ({ role: 'status' }),
    }),
  }),
})

export const colorView = defineView(panel, {
  input: input<readonly string[]>(),
  parts: {
    root: 'div',
    choices: 'div',
    choice: 'button',
    more: 'button',
    header: 'div',
    sample: 'span',
    info: 'div',
    name: 'strong',
    details: 'span',
    contrast: 'div',
    ratio: 'span',
    formats: 'div',
    copy: 'button',
    format: 'span',
    code: 'span',
    caption: 'div',
    ramp: 'div',
    paint: 'i',
    step: 'span',
    status: 'div',
  },
}, ({ input: colors, state }, s) => {
  const source = colors[state.selected] ?? colors[0]
  const { name, formats, opacity, black, white, shades } = describeColor(source)
  return (
    <s.Root>
      {colors.length > 1 && (
        <s.Choices>
          {colors.slice(0, state.limit).map((value, index) => (
            <s.Choice
              id={String(index)}
              key={index}
              index={index}
              source={value}
              vars={{
                paint: colorPaint(value),
              }}
            />
          ))}
          {colors.length > state.limit && (
            <s.More>
              +
              {Math.min(32, colors.length - state.limit)}
            </s.More>
          )}
        </s.Choices>
      )}
      <s.Header>
        <s.Sample vars={{ paint: formats.HEX }} />
        <s.Info>
          <s.Name>{name}</s.Name>
          <s.Details>{`${formats.HEX} · ${opacity}% opacity`}</s.Details>
        </s.Info>
        <s.Contrast label="WCAG contrast with black and white text">
          <s.Ratio data={{ ink: 'black' }}>{`Black ${black.toFixed(2)}:1`}</s.Ratio>
          <s.Ratio data={{ ink: 'white' }}>{`White ${white.toFixed(2)}:1`}</s.Ratio>
        </s.Contrast>
      </s.Header>
      <s.Formats>
        {Object.entries(formats).map(([format, value]) => (
          <s.Copy id={format} key={format} content={value}>
            <s.Format>{format}</s.Format>
            <s.Code>{value}</s.Code>
          </s.Copy>
        ))}
      </s.Formats>
      <s.Caption>
        Theme scale
        <s.Status>
          {state.message || (opacity < 100
            ? 'Contrast on white · Scale uses opaque colors'
            : 'Click a value or shade to copy')}
        </s.Status>
      </s.Caption>
      <s.Ramp>
        {shades.map(({ step, paint }) => (
          <s.Copy id={step} key={step} content={paint}>
            <s.Paint vars={{ paint }} />
            <s.Step>{step}</s.Step>
          </s.Copy>
        ))}
      </s.Ramp>
    </s.Root>
  )
})

// Position in the browser's top layer so table and tree overflow never clip the panel.
export function placeColorPopover(popover: HTMLElement) {
  const anchor = popover.previousElementSibling?.getBoundingClientRect()
  if (!anchor)
    return
  requestAnimationFrame(() => {
    if (!popover.matches(':popover-open'))
      return
    const { width, height } = popover.getBoundingClientRect()
    const above = anchor.top - height - 8
    const below = anchor.bottom + 8
    const top = below + height > window.innerHeight - 12 && above >= 12
      ? above
      : below
    popover.style.left = `${Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12))}px`
    popover.style.top = `${Math.max(12, Math.min(top, window.innerHeight - height - 12))}px`
  })
}
