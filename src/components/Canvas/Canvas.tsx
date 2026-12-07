import { useEffect, useRef } from 'react'
import { paperColor, useBoard, useCamera } from '../../store/canvasStore'
import type { CanvasElement as Item, Point } from '../../types/canvas.types'
import {
  distance,
  mid,
  handles,
  hit,
  rect,
  getElementBounds,
  isBox,
  isLine,
  move,
  family,
  type Bounds,
} from '../../utils/hittest'
import { getScreenToWorld } from '../../utils/math'
import { shortcuts, wheel, panZoom } from './interaction'
import { paint } from './paint'
import { textLayout } from '../../utils/render'

const board = useBoard.getState
function world(p: Point) {
  const c = useCamera.getState()
  return getScreenToWorld(p.x, p.y, c, c.zoom)
}
type Drag = {
  kind: 'draw' | 'marquee' | 'move' | 'resize' | 'connector' | 'erase' | 'pan'
  start: Point
  original: Item[]
  ids: string[]
  handle?: number
  draft?: Item
}
export default function Canvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    let drag: Drag | undefined,
      preview: Item[] | undefined,
      box: Bounds | undefined,
      editor: HTMLTextAreaElement | undefined
    let readyToType: { id: string; created: boolean } | undefined
    let editing: string | undefined,
      space = false,
      frame = 0
    const pointers = new Map<number, Point>()
    const refresh = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          paint(canvas, preview, box, editing)
        })
    }
    function cursor() {
      const tool = board().tool
      canvas.style.cursor =
        drag?.kind === 'pan'
          ? 'grabbing'
          : space || tool === 'pan'
            ? 'grab'
            : tool === 'select'
              ? 'default'
              : tool === 'text'
                ? 'text'
                : 'crosshair'
    }
    function resize() {
      const ratio = Math.min(3, devicePixelRatio || 1)
      canvas.width = innerWidth * ratio
      canvas.height = innerHeight * ratio
      refresh()
    }
    function reset() {
      drag = undefined
      preview = undefined
      box = undefined
      refresh()
      cursor()
    }
    function edit(at: Point, existing?: Item, firstKey = '') {
      if (editor || drag) return
      const s = board(),
        c = useCamera.getState()
      const item: Item = existing ?? {
        id: crypto.randomUUID(),
        type: 'text',
        ...at,
        width: 0,
        height: 0,
        points: [],
        ...s.style,
      }
      const label = isBox(item)
      if (!label && item.type !== 'text') return
      readyToType = undefined
      const ta = document.createElement('textarea')
      editor = ta
      editing = item.id
      ta.value = firstKey || item.text || ''
      ta.rows = 1
      ta.wrap = 'off'
      ta.className = 'canvas-editor'
      ta.setAttribute('aria-label', label ? 'Text inside shape' : 'Canvas text')
      const textAlign = label && !item.text ? ('center' as const) : item.textAlign
      const layout = () => {
        const t = textLayout(
          canvas.getContext('2d')!,
          { ...item, text: ta.value, textAlign },
          paperColor(s),
        )
        // Allow room for the caret without moving the text's anchor.
        const extra = label ? 4 : Math.max(4, 32 - t.width * c.zoom)
        const offset = t.align === 'center' ? extra / 2 : t.align === 'right' ? extra : 0
        Object.assign(ta.style, {
          fontFamily: family(item),
          fontSize: t.font * c.zoom + 'px',
          lineHeight: t.lineHeight * c.zoom + 'px',
          textAlign: t.align,
          color: t.color,
          caretColor: t.color,
          left: c.x + t.left * c.zoom - offset + 'px',
          top: c.y + t.top * c.zoom + 'px',
          width: t.width * c.zoom + extra + 'px',
          height: Math.ceil(t.lineHeight * t.lines.length * c.zoom) + 1 + 'px',
        })
      }
      const close = (save: boolean) => {
        if (editor !== ta) return
        editor = undefined
        editing = undefined
        ta.remove()
        refresh()
        const text = ta.value.trim()
        if (!save || text === (item.text ?? '')) return
        const updated = {
          ...item,
          text,
          textAlign,
        }
        const items = board().elements
        const drop = !text && !label
        const next = drop
          ? items.filter((e) => e.id !== item.id)
          : existing
            ? items.map((e) => (e.id === item.id ? updated : e))
            : [...items, updated]
        if (!s.locked || existing) s.setTool('select')
        s.commit(next, drop || board().tool !== 'select' ? [] : [item.id])
      }
      ta.oninput = layout
      ta.onblur = () => close(true)
      ta.onkeydown = (e) => {
        if (e.isComposing) return
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
          e.preventDefault()
          close(e.key === 'Enter')
        }
      }
      document.body.append(ta)
      layout()
      ta.focus({ preventScroll: true })
      if (firstKey) ta.setSelectionRange(firstKey.length, firstKey.length)
      else ta.select()
      refresh()
    }
    const find = (p: Point) =>
      board().elements.findLast((e) => hit(e, p, 6 / useCamera.getState().zoom))
    function double(e: MouseEvent) {
      if (editor || space || ['pan', 'eraser', 'freehand'].includes(board().tool)) return
      const p = world(e),
        item = find(p)
      if (item && isLine(item)) {
        if (board().tool === 'select' && item.bend)
          board().commit(
            board().elements.map((el) => (el === item ? { ...el, bend: undefined } : el)),
          )
        return
      }
      edit(p, item)
    }
    function erase(p: Point) {
      const s = board(),
        radius = (s.eraserSize * 4) / useCamera.getState().zoom
      preview = (preview ?? s.elements).filter((e) => !hit(e, p, radius))
    }
    function down(e: PointerEvent) {
      if (e.button > 1) return
      readyToType = undefined
      editor?.blur()
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointers.size > 1) {
        reset()
        return
      }
      const s = board(),
        tool = s.tool,
        p = world(e),
        unit = 1 / useCamera.getState().zoom
      const base = { start: p, original: s.elements, ids: s.selected }
      if (e.button === 1 || space || tool === 'pan') {
        drag = { ...base, kind: 'pan' }
        cursor()
        return
      }
      if (tool === 'text') {
        e.preventDefault()
        const target = find(p)
        edit(p, target && (isBox(target) || target.type === 'text') ? target : undefined)
        return
      }
      if (tool === 'eraser') {
        drag = { ...base, kind: 'erase' }
        erase(p)
        refresh()
        return
      }
      if (tool !== 'select') {
        const draft: Item = {
          ...s.style,
          id: crypto.randomUUID(),
          type: tool,
          ...p,
          width: 0,
          height: 0,
          points: [p],
        }
        drag = { ...base, kind: 'draw', draft }
        return
      }
      const single =
        s.selected.length === 1 ? s.elements.find((el) => el.id === s.selected[0]) : undefined
      const additive = e.shiftKey || e.ctrlKey || e.metaKey
      if (single && !additive) {
        if (isLine(single)) {
          const handle = handles(single).findIndex((h) => distance(h, p) < 10 * unit)
          if (handle >= 0) {
            drag = { ...base, kind: 'connector', handle }
            return
          }
        }
        const b = getElementBounds(single)
        if (isBox(single) && distance(p, { x: b.maxX, y: b.maxY }) < 10 * unit) {
          drag = { ...base, kind: 'resize' }
          return
        }
      }
      const item = find(p)
      if (!item) {
        const ids = additive ? s.selected : []
        s.select(ids)
        drag = { ...base, kind: 'marquee', ids }
        return
      }
      const selected = s.selected.includes(item.id)
      const ids = additive
        ? selected
          ? s.selected.filter((id) => id !== item.id)
          : [...s.selected, item.id]
        : selected
          ? s.selected
          : [item.id]
      s.select(ids)
      if (!additive && ids.length === 1 && isBox(item) && !item.text)
        readyToType = { id: item.id, created: false }
      if (ids.includes(item.id)) drag = { ...base, kind: 'move', ids }
    }
    function motion(e: PointerEvent) {
      const prev = pointers.get(e.pointerId)
      if (!prev) return
      const now = { x: e.clientX, y: e.clientY }
      pointers.set(e.pointerId, now)
      if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)![1]
        panZoom(
          mid(prev, other),
          mid(now, other),
          distance(now, other) / Math.max(1, distance(prev, other)),
        )
        return
      }
      const d = drag
      if (!d) return
      if (d.kind === 'pan') {
        panZoom(prev, now, 1)
        return
      }
      const p = world(now),
        a = d.start,
        dx = p.x - a.x,
        dy = p.y - a.y
      if (d.kind === 'erase') erase(p)
      else if (d.kind === 'marquee') box = rect(a, p)
      else if (d.kind === 'draw' && d.draft) {
        const item = d.draft
        if (item.type === 'freehand') item.points.push(p)
        else if (isLine(item)) {
          const angle = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4
          item.points = [
            a,
            e.shiftKey
              ? {
                  x: a.x + distance(a, p) * Math.cos(angle),
                  y: a.y + distance(a, p) * Math.sin(angle),
                }
              : p,
          ]
        } else {
          const length = Math.max(Math.abs(dx), Math.abs(dy))
          item.width = e.shiftKey ? (Math.sign(dx) || 1) * length : dx
          item.height = e.shiftKey ? (Math.sign(dy) || 1) * length : dy
        }
        preview = [...d.original, item]
      } else {
        const ids = new Set(d.ids)
        preview = d.original.map((el) => {
          if (!ids.has(el.id)) return el
          if (d.kind === 'move') return move(el, dx, dy)
          if (d.kind === 'resize') {
            const b = getElementBounds(el)
            return {
              ...el,
              x: b.minX,
              y: b.minY,
              width: Math.max(4, p.x - b.minX),
              height: Math.max(4, p.y - b.minY),
            }
          }
          const [from, , to] = handles(el)
          if (d.handle === 1) return { ...el, bend: p }
          return { ...el, points: d.handle === 0 ? [p, to] : [from, p] }
        })
      }
      refresh()
    }
    function up(e: PointerEvent) {
      if (!pointers.has(e.pointerId)) return
      const d = drag
      if (d && d.kind !== 'pan' && d.kind !== 'erase' && distance(d.start, world(e)) > 0) motion(e)
      pointers.delete(e.pointerId)
      if (!d) return
      const s = board()
      if (d.kind === 'marquee' && box) {
        const b = box
        const matches = s.elements.filter((item) => {
          const r = getElementBounds(item)
          return r.minX >= b.minX && r.maxX <= b.maxX && r.minY >= b.minY && r.maxY <= b.maxY
        })
        s.select([...new Set([...d.ids, ...matches.map((e) => e.id)])])
      } else if (d.kind === 'draw' && d.draft) {
        const item = d.draft
        if (
          item.type === 'freehand'
            ? item.points.length > 1
            : distance(d.start, world(e)) * useCamera.getState().zoom >= 3
        ) {
          const auto = !s.locked && item.type !== 'freehand'
          if (auto) s.setTool('select')
          if (auto && isBox(item)) readyToType = { id: item.id, created: true }
          s.commit([...s.elements, item], auto ? [item.id] : [])
        }
      } else if (
        preview &&
        d.original === s.elements &&
        (d.kind === 'erase' || distance(d.start, world(e)) > 0.01)
      ) {
        s.commit(preview)
      }
      reset()
    }
    function cancel() {
      pointers.clear()
      space = false
      reset()
    }
    function key(e: KeyboardEvent) {
      if (editor || document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement)
        return
      if (e.key === 'Escape' && drag) {
        cancel()
        return
      }
      if (drag) return
      if (
        e.code === 'Space' &&
        !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      ) {
        e.preventDefault()
        space = true
        cursor()
        return
      }
      // Immediately after drawing or selecting an empty shape, the first letter is
      // text, even when it is also a tool shortcut. Esc returns to normal shortcuts.
      if (
        readyToType &&
        e.target === canvas &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.isComposing &&
        e.key.length === 1 &&
        /[\p{L}\p{N}]/u.test(e.key)
      ) {
        const s = board()
        const shape = s.elements.find((el) => el.id === readyToType?.id)
        const similar =
          !readyToType.created &&
          e.shiftKey &&
          e.key.toLowerCase() === 's' &&
          s.elements.some((el) => el !== shape && el.type === shape?.type)
        if (
          !similar &&
          shape &&
          !shape.text &&
          s.selected.length === 1 &&
          s.selected[0] === shape.id
        ) {
          e.preventDefault()
          edit(shape, shape, e.key)
          return
        }
      }
      if (!['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) readyToType = undefined
      shortcuts(e, () => {
        const s = board(),
          item = s.elements.find((el) => el.id === s.selected[0])
        if (s.selected.length === 1 && item) edit(item, item)
      })
    }
    function release(e: KeyboardEvent) {
      if (e.code === 'Space') {
        space = false
        cursor()
      }
    }
    // WebKit emits gesture events for trackpad pinch. Chromium sends Ctrl+wheel.
    let lastScale = 1
    function gesture(event: Event) {
      if (editor || drag || pointers.size >= 2) return
      event.preventDefault()
      const e = event as MouseEvent & { scale: number }
      if (event.type === 'gesturestart') lastScale = 1
      if (event.type === 'gesturechange' && e.scale > 0) {
        const at = { x: e.clientX ?? innerWidth / 2, y: e.clientY ?? innerHeight / 2 }
        panZoom(at, at, e.scale / lastScale)
        lastScale = e.scale
      }
    }
    function scroll(e: WheelEvent) {
      e.preventDefault()
      if (!drag && !editor) wheel(e)
    }
    const unboard = useBoard.subscribe(() => {
        refresh()
        cursor()
      }),
      uncamera = useCamera.subscribe(refresh)
    const gestures = ['gesturestart', 'gesturechange', 'gestureend']
    gestures.forEach((name) => canvas.addEventListener(name, gesture, { passive: false }))
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', motion)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', cancel)
    canvas.addEventListener('dblclick', double)
    canvas.addEventListener('wheel', scroll, { passive: false })
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', cancel)
    window.addEventListener('resize', resize)
    resize()
    cursor()
    return () => {
      unboard()
      uncamera()
      cancelAnimationFrame(frame)
      if (editor) {
        editor.onblur = null
        editor.remove()
      }
      gestures.forEach((name) => canvas.removeEventListener(name, gesture))
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', motion)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('dblclick', double)
      canvas.removeEventListener('wheel', scroll)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('resize', resize)
    }
  }, [])
  return (
    <canvas
      ref={ref}
      tabIndex={0}
      aria-label="NexBoard drawing canvas"
      style={{
        width: '100%',
        height: '100%',
        touchAction: 'none',
        display: 'block',
        outline: 'none',
      }}
    />
  )
}
