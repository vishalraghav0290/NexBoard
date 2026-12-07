import type { CanvasElement as Item, Point } from '../types/canvas.types'

export const isLine = (e: Item) => e.type === 'arrow' || e.type === 'line'
export const isBox = (e: Item) => ['ellipse', 'diamond', 'rectangle'].includes(e.type)
export const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const size = (e: Item) => Number(e.fontSize) || 24
export const family = (e: Item) =>
  ({ normal: 'sans-serif', handwritten: 'cursive', serif: 'serif', code: 'monospace' })[
    e.fontFamily ?? 'normal'
  ]

export function handles(e: Item) {
  const a = e.points[0] ?? e,
    b = e.points.at(-1) ?? a
  return [a, e.bend ?? mid(a, b), b]
}

// The visible handle is the point on the curve at t=.5, not its control point.
export function control(e: Item) {
  const [a, m, b] = handles(e)
  return { x: 2 * m.x - (a.x + b.x) / 2, y: 2 * m.y - (a.y + b.y) / 2 }
}
export function curve(e: Item, t: number) {
  const [a, , b] = handles(e),
    c = control(e),
    u = 1 - t
  return {
    x: u * u * a.x + 2 * t * u * c.x + t * t * b.x,
    y: u * u * a.y + 2 * t * u * c.y + t * t * b.y,
  }
}
export function move(e: Item, dx: number, dy: number): Item {
  const shift = (p: Point) => ({ x: p.x + dx, y: p.y + dy })
  return { ...e, ...shift(e), points: e.points.map(shift), bend: e.bend && shift(e.bend) }
}

export function rect(a: Point, b: Point) {
  return {
    minX: Math.min(a.x, b.x),
    maxX: Math.max(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxY: Math.max(a.y, b.y),
  }
}
export type Bounds = ReturnType<typeof rect>
function include(b: Bounds, p: Point) {
  b.minX = Math.min(b.minX, p.x)
  b.maxX = Math.max(b.maxX, p.x)
  b.minY = Math.min(b.minY, p.y)
  b.maxY = Math.max(b.maxY, p.y)
}
let measure: CanvasRenderingContext2D | null
export function getElementBounds(e: Item): Bounds {
  if (isBox(e)) return rect(e, { x: e.x + e.width, y: e.y + e.height })
  if (e.type === 'text') {
    const lines = (e.text || '').split('\n')
    measure ??= document.createElement('canvas').getContext('2d')
    let width = 1
    if (measure) {
      measure.font = size(e) + 'px ' + family(e)
      for (const line of lines) width = Math.max(width, measure.measureText(line).width)
    }
    return rect(e, { x: e.x + width, y: e.y + lines.length * size(e) * 1.25 })
  }
  const start = e.points[0] ?? e,
    bounds = rect(start, start)
  for (const p of e.points) include(bounds, p)
  if (e.bend) {
    const [a, , b] = handles(e),
      c = control(e)
    for (const axis of ['x', 'y'] as const) {
      const t = (a[axis] - c[axis]) / (a[axis] - 2 * c[axis] + b[axis])
      if (t > 0 && t < 1) include(bounds, curve(e, t))
    }
  }
  return bounds
}
export function sceneBounds(items: Item[]) {
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  for (const e of items) {
    const b = getElementBounds(e),
      pad = e.strokeWidth / 2 + (e.type === 'arrow' ? Math.max(12, 3 * e.strokeWidth) : 0)
    include(bounds, { x: b.minX - pad, y: b.minY - pad })
    include(bounds, { x: b.maxX + pad, y: b.maxY + pad })
  }
  return bounds
}
function segment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const t = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
  )
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy })
}
export function hit(e: Item, p: Point, tolerance: number) {
  const pad = tolerance + e.strokeWidth / 2
  if (isLine(e) || e.type === 'freehand') {
    let prev = e.points[0]
    if (!prev) return false
    if (distance(prev, p) <= pad) return true
    const steps = e.bend
      ? Math.min(256, Math.max(16, Math.ceil(Math.sqrt(distance(control(e), prev) / pad) * 2)))
      : e.points.length - 1
    for (let i = 1; i <= steps; i++) {
      const next = e.bend ? curve(e, i / steps) : e.points[i]
      if (segment(p, prev, next) <= pad) return true
      prev = next
    }
    return false
  }
  const b = getElementBounds(e)
  const x = Math.abs(p.x - (b.minX + b.maxX) / 2) / ((b.maxX - b.minX) / 2 + pad)
  const y = Math.abs(p.y - (b.minY + b.maxY) / 2) / ((b.maxY - b.minY) / 2 + pad)
  return e.type === 'ellipse'
    ? x * x + y * y <= 1
    : e.type === 'diamond'
      ? x + y <= 1
      : x <= 1 && y <= 1
}
