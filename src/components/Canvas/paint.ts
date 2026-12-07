import { useBoard, useCamera, paperColor } from '../../store/canvasStore'
import type { CanvasElement as Item } from '../../types/canvas.types'
import { getElementBounds, handles, isBox, isLine, type Bounds } from '../../utils/hittest'
import { draw } from '../../utils/render'

export function paint(
  canvas: HTMLCanvasElement,
  preview?: Item[],
  marquee?: Bounds,
  editing?: string,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const board = useBoard.getState(),
    c = useCamera.getState()
  const dpr = canvas.width / innerWidth
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = paperColor(board)
  ctx.fillRect(0, 0, innerWidth, innerHeight)
  if (board.grid !== 'plain') {
    let gap = 24 * c.zoom
    while (gap < 14) gap *= 2
    ctx.fillStyle = ctx.strokeStyle = board.theme === 'dark' ? '#9ca3af55' : '#47556938'
    ctx.lineWidth = 0.6
    ctx.beginPath()
    for (let x = c.x % gap; x < innerWidth; x += gap) {
      if (board.grid === 'dots') {
        for (let y = c.y % gap; y < innerHeight; y += gap) ctx.fillRect(x, y, 1.6, 1.6)
      } else {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, innerHeight)
      }
    }
    if (board.grid === 'lines')
      for (let y = c.y % gap; y < innerHeight; y += gap) {
        ctx.moveTo(0, y)
        ctx.lineTo(innerWidth, y)
      }
    ctx.stroke()
  }
  ctx.translate(c.x, c.y)
  ctx.scale(c.zoom, c.zoom)
  const items = preview ?? board.elements
  for (const e of items) draw(ctx, e, paperColor(board), e.id === editing)
  const unit = 1 / c.zoom,
    ids = new Set(board.selected)
  ctx.lineWidth = 1.5 * unit
  ctx.strokeStyle = '#5574ed'
  ctx.fillStyle = '#fff'
  for (const e of items) {
    if (!ids.has(e.id) || editing) continue
    const { minX, minY, maxX, maxY } = getElementBounds(e)
    if (!isLine(e) || ids.size > 1) {
      ctx.setLineDash([4 * unit, 3 * unit])
      ctx.strokeRect(
        minX - 4 * unit,
        minY - 4 * unit,
        maxX - minX + 8 * unit,
        maxY - minY + 8 * unit,
      )
      ctx.setLineDash([])
    }
    if (ids.size === 1) {
      const points = isLine(e) ? handles(e) : isBox(e) ? [{ x: maxX, y: maxY }] : []
      points.forEach((p, i) => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, 5.5 * unit, 0, Math.PI * 2)
        ctx.fillStyle = i === 1 ? '#b9c9ff' : 'white'
        ctx.fill()
        ctx.stroke()
      })
    }
  }
  if (marquee) {
    const { minX, minY, maxX, maxY } = marquee
    ctx.fillStyle = '#5574ed1c'
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY)
    ctx.strokeRect(minX, minY, maxX - minX, maxY - minY)
  }
}
