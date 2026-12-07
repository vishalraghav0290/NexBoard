import { create } from 'zustand'
import {
  saveElements,
  loadElements,
  saveTheme,
  loadTheme,
  saveStrokeColor,
  loadStrokeColor,
  saveCurrentTool,
  loadCurrentTool,
  saveCamera,
  loadCamera,
} from '../utils/storage'
import { isBox, move, sceneBounds } from '../utils/hittest'
import type {
  CanvasElement as Item,
  ToolType,
  Point,
  Theme,
  FontFamily,
  TextAlign,
  StrokeStyle,
  CameraState,
} from '../types/canvas.types'

export type Style = {
  strokeColor: string
  strokeWidth: number
  fillColor: string
  opacity: number
  strokeStyle: StrokeStyle
  fontFamily: FontFamily
  fontSize: string
  textAlign: TextAlign
}
type Grid = 'plain' | 'dots' | 'lines'
type Board = {
  theme: Theme
  paper: string
  grid: Grid
  tool: ToolType
  eraserSize: number
  locked: boolean
  style: Style
  elements: Item[]
  selected: string[]
  past: Item[][]
  future: Item[][]
  saved: boolean
  select: (ids: string[]) => void
  selectSimilar: () => void
  setTool: (tool: ToolType) => void
  commit: (next: Item[], ids?: string[]) => void
  restyle: (patch: Partial<Style>) => void
  undo: () => void
  redo: () => void
  clear: () => void
  remove: () => void
  duplicate: () => void
  toggleTheme: () => void
  background: (paper: string, grid: Grid) => void
}
const theme = loadTheme()
const defaults: Style = {
  strokeColor: loadStrokeColor(theme),
  fillColor: 'transparent',
  strokeWidth: 2,
  opacity: 100,
  strokeStyle: 'solid',
  fontSize: '24',
  fontFamily: 'normal',
  textAlign: 'left',
}

function preference(key: string) {
  try {
    return localStorage.getItem('tdc_' + key)
  } catch {
    return null
  }
}
const grid = preference('grid')
export function paperColor(board: Pick<Board, 'paper' | 'theme'>) {
  return board.paper || (board.theme === 'dark' ? '#17191f' : '#fafbfe')
}
export const useBoard = create<Board>((set, get) => ({
  theme,
  grid: grid === 'dots' || grid === 'lines' ? grid : 'plain',
  paper: preference('paper') || '',
  elements: loadElements(),
  selected: [],
  past: [],
  future: [],
  saved: true,
  tool: loadCurrentTool() as ToolType,
  eraserSize: 2,
  locked: false,
  style: defaults,
  setTool(tool) {
    saveCurrentTool(tool)
    set({ tool, selected: [] })
  },
  select(selected) {
    set({ selected })
  },
  selectSimilar() {
    const { selected, elements, select } = get()
    const sample = elements.find((e) => e.id === selected[0])
    if (sample) select(elements.filter((e) => e.type === sample.type).map((e) => e.id))
  },
  commit(elements, selected = get().selected) {
    const s = get()
    if (
      elements === s.elements ||
      (elements.length === s.elements.length && elements.every((e, i) => e === s.elements[i]))
    )
      return
    set({
      elements,
      selected,
      past: [...s.past.slice(-59), s.elements],
      future: [],
      saved: saveElements(elements),
    })
  },
  restyle(patch) {
    const s = get()
    if (!s.selected.length) {
      if (patch.strokeColor) saveStrokeColor(patch.strokeColor)
      set({ style: { ...s.style, ...patch } })
      return
    }
    const ids = new Set(s.selected)
    s.commit(
      s.elements.map((e) => {
        if (!ids.has(e.id) || ('fillColor' in patch && !isBox(e))) return e
        if (
          ('fontSize' in patch || 'fontFamily' in patch || 'textAlign' in patch) &&
          !isBox(e) &&
          e.type !== 'text'
        )
          return e
        return { ...e, ...patch }
      }),
    )
  },
  undo() {
    const s = get(),
      elements = s.past.at(-1)
    if (elements)
      set({
        elements,
        selected: [],
        past: s.past.slice(0, -1),
        future: [...s.future, s.elements],
        saved: saveElements(elements),
      })
  },
  redo() {
    const s = get(),
      elements = s.future.at(-1)
    if (elements)
      set({
        elements,
        selected: [],
        future: s.future.slice(0, -1),
        past: [...s.past, s.elements],
        saved: saveElements(elements),
      })
  },
  clear() {
    get().commit([], [])
  },
  remove() {
    const s = get(),
      ids = new Set(s.selected)
    s.commit(
      s.elements.filter((e) => !ids.has(e.id)),
      [],
    )
  },
  duplicate() {
    const s = get(),
      ids = new Set(s.selected)
    const copies = s.elements
      .filter((e) => ids.has(e.id))
      .map((e) => ({ ...move(e, 22, 22), id: crypto.randomUUID() }))
    s.commit(
      [...s.elements, ...copies],
      copies.map((e) => e.id),
    )
  },
  toggleTheme() {
    const s = get(),
      theme = s.theme === 'light' ? 'dark' : 'light'
    saveTheme(theme)
    const ink = s.style.strokeColor
    if (!s.paper && ink === (theme === 'dark' ? '#000000' : '#ffffff')) {
      const strokeColor = theme === 'dark' ? '#ffffff' : '#000000'
      saveStrokeColor(strokeColor)
      set({ style: { ...s.style, strokeColor } })
    }
    set({ theme })
  },
  background(paper, grid) {
    set({ paper, grid })
    try {
      localStorage.setItem('tdc_paper', paper)
      localStorage.setItem('tdc_grid', grid)
    } catch {
      /* session only */
    }
  },
}))

export const useCamera = create<CameraState>(() => loadCamera())
export function camera(next: CameraState) {
  useCamera.setState(next)
  saveCamera(next)
}
export function zoomAt(factor: number, point: Point = { x: innerWidth / 2, y: innerHeight / 2 }) {
  const old = useCamera.getState(),
    zoom = Math.max(0.1, Math.min(30, old.zoom * factor))
  camera({
    zoom,
    x: point.x - ((point.x - old.x) * zoom) / old.zoom,
    y: point.y - ((point.y - old.y) * zoom) / old.zoom,
  })
}
export function fit(selection = false) {
  const { elements, selected } = useBoard.getState()
  const items =
    selection && selected.length ? elements.filter((e) => selected.includes(e.id)) : elements
  if (!items.length) return camera({ x: 0, y: 0, zoom: 1 })
  const b = sceneBounds(items),
    left = innerWidth > 900 ? 235 : 0
  const zoom = Math.max(
    0.1,
    Math.min(
      3,
      (innerWidth - left - 100) / (b.maxX - b.minX),
      (innerHeight - 200) / (b.maxY - b.minY),
    ),
  )
  camera({
    zoom,
    x: (innerWidth + left - (b.minX + b.maxX) * zoom) / 2,
    y: (innerHeight - (b.minY + b.maxY) * zoom) / 2,
  })
}
