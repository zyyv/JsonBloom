import type { JsonNode } from '@superjson/core'
import { chartPoints } from '@superjson/core'
import { useId, useMemo, useState } from 'react'

export function Chart({ node }: { node: JsonNode }) {
  const values = node.value as number[]
  const id = useId()
  const points = useMemo(() => chartPoints(values), [values])
  const line = useMemo(() => points.map(p => `${p.x},${p.y}`).join(' '), [points])
  const [active, setActive] = useState<number>()
  const current = points[active ?? values.length - 1] ?? points.at(-1)!
  const count = Math.min(6, values.length)
  return (
    <div className="sj-chart">
      <strong>{current.value.toLocaleString('en-US')}</strong>
      {' '}
      <small>
        {active === undefined
          ? 'Latest'
          : `#${active + 1}`}
      </small>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        onPointerLeave={() => setActive(undefined)}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setActive(Math.round((e.clientX - rect.left) / rect.width * (values.length - 1)))
        }}
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".26" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {[6, 35, 65, 94].map(y => <path key={y} d={`M0 ${y}h100`} stroke="var(--sj-line)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />)}
        <polygon points={`0,100 ${line} 100,100`} fill={`url(#${id})`} />
        <polyline points={line} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
        <line x1={current.x} x2={current.x} y1={current.y} y2="100" stroke="currentColor" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      </svg>
      <div>
        {Array.from({ length: count }, (_, i) => (
          <small key={i}>
            #
            {1 + Math.round(i * (values.length - 1) / (count - 1))}
          </small>
        ))}
      </div>
    </div>
  )
}
