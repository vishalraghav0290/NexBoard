import { useState, useRef } from 'react'
import { Minus, Plus, Undo2, Redo2, Maximize, Trash2, Keyboard, X } from 'lucide-react'
import { fit, useBoard, useCamera, zoomAt } from '../../store/canvasStore'

const hints = [
  ['Select · Hand · Pencil · Eraser', 'V · H · P · E'],
  ['Rectangle · Ellipse · Diamond', 'R · O · D'],
  ['Line · Arrow · Text', 'L · A · T'],
  ['Repeat drawing tool', 'Q'],
  ['Add to selection', 'Shift + click'],
  ['Select same type', 'Shift + S'],
  ['Select all · Duplicate', '⌘/Ctrl A · D'],
  ['Move 1 or 10 pixels', 'Arrows · Shift + arrows'],
  ['Square, circle or 45° line', 'Shift + drag'],
  ['Text or shape label', 'Double-click · Enter'],
  ['New line · Cancel', 'Shift + Enter · Esc'],
  ['Bend line or arrow', 'Drag middle dot'],
  ['Pan', 'Two-finger scroll · Space + drag'],
  ['Zoom', 'Pinch · Ctrl/⌘ + scroll'],
  ['Fit board · Fit selection', 'Shift + 1 · Shift + 2'],
  ['Reset zoom', '0'],
  ['Undo · Redo', '⌘/Ctrl Z · Shift Z'],
]
export default function BottomControls() {
  const s = useBoard(),
    zoom = useCamera((c) => c.zoom)
  const help = useRef<HTMLDialogElement>(null)
  const [cleared, setCleared] = useState(false)
  return (
    <>
      <footer>
        <div className="panel">
          <button title="Zoom out" onClick={() => zoomAt(1 / 1.2)}>
            <Minus />
          </button>
          <button title="Reset zoom" onClick={() => zoomAt(1 / zoom)}>
            {Math.round(zoom * 100)}%
          </button>
          <button title="Zoom in" onClick={() => zoomAt(1.2)}>
            <Plus />
          </button>
          <button title="Fit board" onClick={() => fit()}>
            <Maximize />
          </button>
        </div>
        <div className="panel">
          <button title="Undo" disabled={!s.past.length} onClick={s.undo}>
            <Undo2 />
          </button>
          <button title="Redo" disabled={!s.future.length} onClick={s.redo}>
            <Redo2 />
          </button>
        </div>
      </footer>
      <div className="panel utilities">
        <button
          title="Clear canvas"
          className="danger"
          disabled={!s.elements.length}
          onClick={() => {
            s.clear()
            setCleared(true)
          }}
        >
          <Trash2 />
        </button>
        <button title="Keyboard shortcuts (?)" onClick={() => help.current?.showModal()}>
          <Keyboard />
        </button>
      </div>
      {!s.saved ? (
        <div className="notice" role="alert">
          Browser storage full or unavailable. Export before leaving.
        </div>
      ) : cleared && !s.elements.length && s.past.length > 0 ? (
        <div className="notice" role="status">
          Canvas cleared{' '}
          <button
            onClick={() => {
              s.undo()
              setCleared(false)
            }}
          >
            Undo
          </button>
        </div>
      ) : null}
      <dialog id="shortcuts" ref={help} aria-label="Keyboard shortcuts" className="panel">
        <header>
          Keyboard shortcuts
          <button title="Close" onClick={() => help.current?.close()}>
            <X />
          </button>
        </header>
        {hints.map(([action, keys]) => (
          <div key={action}>
            {action}
            <kbd>{keys}</kbd>
          </div>
        ))}
        <a href="/guide.html" target="_blank" rel="noreferrer">
          Read the drawing guide ↗
        </a>
      </dialog>
    </>
  )
}
