import type { NodeProps, ValueProps } from './index'
import { View } from '@sekiso/react'
import { colorPaint } from '@superjson/core'
import { colorView, placeColorPopover } from '@superjson/ui'
import { useId, useState } from 'react'

export function ColorValue({ node, text }: ValueProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const style = {
    '--paint': colorPaint(node.text),
  } as React.CSSProperties
  return (
    <span className="sj-string">
      <button className="sj-swatch" type="button" aria-label={`Inspect ${node.text}`} popoverTarget={id} style={style} />
      <span
        id={id}
        className="sj-color-popover"
        popover="auto"
        onToggle={(event) => {
          const shown = event.currentTarget.matches(':popover-open')
          if (shown)
            placeColorPopover(event.currentTarget)
          setOpen(shown)
        }}
      >
        {open && <View of={colorView} input={[node.text]} />}
      </span>
      {text}
    </span>
  )
}
export function PalettePanel({ node }: NodeProps) {
  return <div className="sj-palette"><View of={colorView} input={node.value as string[]} /></div>
}
