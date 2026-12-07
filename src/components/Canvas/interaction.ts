import { camera, fit, useBoard, useCamera, zoomAt } from '../../store/canvasStore'
import type { Point, ToolType } from '../../types/canvas.types'
import { move } from '../../utils/hittest'

export const tools: Record<string, ToolType> = {
  v: 'select',
  h: 'pan',
  p: 'freehand',
  e: 'eraser',
  r: 'rectangle',
  o: 'ellipse',
  d: 'diamond',
  l: 'line',
  a: 'arrow',
  t: 'text',
}
export function shortcuts(event: KeyboardEvent, edit: () => void) {
  if (
    event.altKey ||
    event.isComposing ||
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLTextAreaElement ||
    document.querySelector('dialog[open]')
  )
    return
  const key = event.key.toLowerCase(),
    s = useBoard.getState(),
    mod = event.ctrlKey || event.metaKey
  if (mod) {
    if (key === 'z') {
      if (event.shiftKey) s.redo()
      else s.undo()
    } else if (key === 'y') s.redo()
    else if (key === 'a') {
      s.setTool('select')
      s.select(s.elements.map((e) => e.id))
    } else if (key === 'd') s.duplicate()
    else return
  } else if (key === 'escape') s.setTool('select')
  else if (key === 'backspace' || key === 'delete') s.remove()
  else if (key === 'enter' && !(event.target instanceof HTMLButtonElement)) edit()
  else if (event.code === 'Digit1' && event.shiftKey) fit()
  else if (event.code === 'Digit2' && event.shiftKey) fit(true)
  else if (key === '0') zoomAt(1 / useCamera.getState().zoom)
  else if (key === '=' || key === '+') zoomAt(1.2)
  else if (key === '-') zoomAt(1 / 1.2)
  else if (key === '?') document.querySelector<HTMLDialogElement>('#shortcuts')?.showModal()
  else if (key === 's' && event.shiftKey) s.selectSimilar()
  else if (key === 'q') useBoard.setState({ locked: !s.locked })
  else if (Object.hasOwn(tools, key)) s.setTool(tools[key])
  else if (key.startsWith('arrow') && s.selected.length) {
    const step = event.shiftKey ? 10 : 1
    const x = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0
    const y = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0
    s.commit(s.elements.map((e) => (s.selected.includes(e.id) ? move(e, x, y) : e)))
  } else return
  event.preventDefault()
}
export function wheel(e: WheelEvent) {
  const c = useCamera.getState(),
    scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
  if (e.ctrlKey || e.metaKey)
    zoomAt(Math.exp(-e.deltaY * scale * 0.01), { x: e.clientX, y: e.clientY })
  else
    camera({
      ...c,
      x: c.x - (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * scale,
      y: c.y - (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * scale,
    })
}
export function panZoom(start: Point, at: Point, factor: number) {
  const c = useCamera.getState(),
    zoom = Math.min(30, Math.max(0.1, c.zoom * factor))
  camera({
    x: at.x - ((start.x - c.x) * zoom) / c.zoom,
    y: at.y - ((start.y - c.y) * zoom) / c.zoom,
    zoom,
  })
}
