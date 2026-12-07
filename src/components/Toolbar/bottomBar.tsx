import { useState } from 'react'
import { Minus, Plus, Undo2, Redo2, Maximize, Trash2, Keyboard } from 'lucide-react'
import { fit, useBoard, useCamera, zoomAt } from '../../store/canvasStore'

export default function BottomControls() {
  const s = useBoard(),
    zoom = useCamera((c) => c.zoom)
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
        <button
          title="Keyboard shortcuts (?)"
          onClick={() => document.querySelector<HTMLDialogElement>('#shortcuts')?.showModal()}
        >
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
    </>
  )
}
