import {
  MousePointer2,
  Hand,
  Pencil,
  Eraser,
  Square,
  Circle,
  Diamond,
  Minus,
  MoveUpRight,
  Type,
  Lock,
  LockOpen,
  Download,
  Moon,
  Sun,
} from 'lucide-react'
import { useBoard, paperColor } from '../../store/canvasStore'
import { tools } from '../Canvas/interaction'
import { exportToPNG } from '../../utils/export'

const icons = {
  select: MousePointer2,
  pan: Hand,
  freehand: Pencil,
  eraser: Eraser,
  rectangle: Square,
  ellipse: Circle,
  diamond: Diamond,
  line: Minus,
  arrow: MoveUpRight,
  text: Type,
}
export default function TopBar() {
  const s = useBoard()
  const lock = s.locked ? 'Unlock tool' : 'Keep drawing'
  return (
    <>
      <nav className="panel tools" aria-label="Drawing tools">
        {Object.entries(tools).map(([key, id]) => {
          const Icon = icons[id],
            name = id.charAt(0).toUpperCase() + id.slice(1)
          return (
            <button
              key={id}
              title={name + ' (' + key.toUpperCase() + ')'}
              aria-label={name}
              aria-pressed={s.tool === id}
              onClick={() => s.setTool(id)}
            >
              <Icon />
              <small>{key.toUpperCase()}</small>
            </button>
          )
        })}
        <i />
        <button
          title={lock + ' (Q)'}
          aria-label={lock}
          aria-pressed={s.locked}
          onClick={() => useBoard.setState({ locked: !s.locked })}
        >
          {s.locked ? <Lock /> : <LockOpen />}
        </button>
      </nav>
      <div className="actions panel">
        <button title="Toggle theme" onClick={s.toggleTheme}>
          {s.theme === 'dark' ? <Sun /> : <Moon />}
        </button>
        <button
          className="primary"
          title="Export PNG"
          disabled={!s.elements.length}
          onClick={() => exportToPNG(s.elements, paperColor(s))}
        >
          <Download />
          <span>Export PNG</span>
        </button>
      </div>
    </>
  )
}
