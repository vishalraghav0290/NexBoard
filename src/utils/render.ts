import type { CanvasElement as Item } from '../types/canvas.types'
import { control, family, getElementBounds, handles, isLine, size } from './hittest'

function brightness(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114
}
export function draw(ctx: CanvasRenderingContext2D, e: Item, paper: string, editing = false) {
  const ink = strokeInk(e, paper)
  ctx.save()
  ctx.globalAlpha = (e.opacity ?? 100) / 100
  ctx.lineWidth = e.strokeWidth
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  ctx.setLineDash(e.strokeStyle === 'dashed' ? [10, 7] : e.strokeStyle === 'dotted' ? [1, 6] : [])
  const { x, y, width: w, height: h } = e
  ctx.beginPath()
  if (isLine(e)) {
    const [a, , b] = handles(e),
      c = control(e)
    ctx.moveTo(a.x, a.y)
    if (e.bend) ctx.quadraticCurveTo(c.x, c.y, b.x, b.y)
    else ctx.lineTo(b.x, b.y)
    ctx.stroke()
    if (e.type === 'arrow') {
      const angle = Math.atan2(b.y - c.y, b.x - c.x),
        len = Math.max(12, 3 * e.strokeWidth)
      ctx.beginPath()
      ctx.setLineDash([])
      for (const side of [-0.48, 0.48]) {
        ctx.moveTo(b.x, b.y)
        ctx.lineTo(b.x - len * Math.cos(angle + side), b.y - len * Math.sin(angle + side))
      }
      ctx.stroke()
    }
  } else if (e.type === 'freehand') {
    for (const p of e.points) ctx.lineTo(p.x, p.y)
    if (e.points.length === 1) ctx.lineTo(x + 0.01, y)
    ctx.stroke()
  } else if (e.type !== 'text') {
    if (e.type === 'ellipse')
      ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2)
    else if (e.type === 'diamond') {
      ctx.moveTo(x + w / 2, y)
      ctx.lineTo(x + w, y + h / 2)
      ctx.lineTo(x + w / 2, y + h)
      ctx.lineTo(x, y + h / 2)
      ctx.closePath()
    } else ctx.rect(x, y, w, h)
    if (e.fillColor && e.fillColor !== 'transparent') {
      ctx.fillStyle = e.fillColor
      ctx.fill()
    }
    ctx.stroke()
  }
  if (e.text && !editing) {
    const t = textLayout(ctx, e, paper)
    ctx.font = t.font + 'px ' + family(e)
    ctx.textBaseline = 'middle'
    ctx.textAlign = t.align
    ctx.fillStyle = t.color
    const anchor = t.left + (t.align === 'center' ? t.width / 2 : t.align === 'right' ? t.width : 0)
    t.lines.forEach((line, i) => ctx.fillText(line, anchor, t.top + (i + 0.5) * t.lineHeight))
  }
  ctx.restore()
}

function strokeInk(e: Item, paper: string) {
  // Keep neutral ink legible on a changed background without rewriting saved drawings.
  return e.strokeColor === '#000000' && brightness(paper) < 64
    ? '#ffffff'
    : e.strokeColor === '#ffffff' && brightness(paper) > 235
      ? '#172033'
      : e.strokeColor
}

// One layout for live typing, saved text and PNG output. Coordinates are in board units.
export function textLayout(ctx: CanvasRenderingContext2D, e: Item, paper: string) {
  const lines = (e.text ?? '').split('\n')
  const label = e.type !== 'text'
  const align = e.textAlign ?? (label ? 'center' : 'left')
  const b = getElementBounds(e),
    span = b.maxX - b.minX,
    height = b.maxY - b.minY
  const width = label
    ? Math.max(1, span * (e.type === 'diamond' ? 0.54 : e.type === 'ellipse' ? 0.76 : 1) - 14)
    : span
  let font = size(e)
  if (label) {
    ctx.save()
    ctx.font = font + 'px ' + family(e)
    let widest = 1
    for (const line of lines) widest = Math.max(widest, ctx.measureText(line).width)
    ctx.restore()
    font *= Math.min(
      1,
      width / widest,
      Math.max(1, height * (e.type === 'diamond' ? 0.55 : 0.78)) / (font * 1.25 * lines.length),
    )
  }
  const color =
    label && e.fillColor && e.fillColor !== 'transparent'
      ? brightness(e.fillColor) > 150
        ? '#172033'
        : '#ffffff'
      : strokeInk(e, paper)
  const lineHeight = font * 1.25
  return {
    lines,
    align,
    font,
    color,
    width,
    lineHeight,
    left: b.minX + (span - width) / 2,
    top: label ? b.minY + (height - lines.length * lineHeight) / 2 : b.minY,
  }
}
