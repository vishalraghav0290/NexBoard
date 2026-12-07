import type { CanvasElement } from '../types/canvas.types'
import { sceneBounds } from './hittest'
import { draw } from './render'

export function exportToPNG(items: CanvasElement[], paper: string) {
  if (!items.length) return
  const b = sceneBounds(items)
  const w = b.maxX - b.minX + 80,
    h = b.maxY - b.minY + 80
  const scale = Math.min(2, 8192 / w, 8192 / h, Math.sqrt(16000000 / (w * h)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * scale)
  canvas.height = Math.ceil(h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.scale(scale, scale)
  ctx.translate(40 - b.minX, 40 - b.minY)
  items.forEach((e) => draw(ctx, e, paper))
  canvas.toBlob((blob) => {
    if (!blob) return alert('Could not export the drawing. Try a smaller selection.')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'NexBoard-' + Date.now() + '.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
