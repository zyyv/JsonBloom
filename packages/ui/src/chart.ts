interface Point {
  x: number
  y: number
}

// Monotone cubic interpolation for evenly spaced samples. Flatten the
// tangent at peaks and valleys so the curve never invents new extrema.
export function chartPath(points: readonly Point[]) {
  if (!points.length)
    return ''

  function tangent(i: number) {
    if (i === 0)
      return points[1].y - points[0].y
    if (i === points.length - 1)
      return points[i].y - points[i - 1].y
    const left = points[i].y - points[i - 1].y
    const right = points[i + 1].y - points[i].y
    return left * right > 0
      ? 2 * left * right / (left + right)
      : 0
  }

  let path = `M${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const dx = (b.x - a.x) / 3
    path += `C${a.x + dx} ${a.y + tangent(i - 1) / 3} ${b.x - dx} ${b.y - tangent(i) / 3} ${b.x} ${b.y}`
  }
  return path
}
