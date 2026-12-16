import type { NodeProps, ValueProps } from './index'
import { colorPaint } from '@jsonbloom/core'
import { colorView, placeColorPopover } from '@jsonbloom/ui'
import { View } from '@sekiso/react'
import { useId, useState } from 'react'

export function ColorValue({ node, text }: ValueProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const style = {
    '--paint': colorPaint(node.text),
  } as React.CSSProperties
  return (
    <span className="jb-string">
      <button className="jb-swatch" type="button" aria-label={`Inspect ${node.text}`} popoverTarget={id} style={style} />
      <span
        id={id}
        className="jb-color-popover"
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
  return <div className="jb-palette"><View of={colorView} input={node.value as string[]} /></div>
}
