import { useState } from 'react'
import {
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ArrowUpToLine,
  ArrowDownToLine,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Check,
  Slash,
  AlignCenter,
  AlignLeft,
  AlignRight,
} from 'lucide-react'
import { useBoard, paperColor, type Style } from '../../store/canvasStore'
import { isBox, isLine } from '../../utils/hittest'

const inks = [
  '#000000',
  '#475569',
  '#e03131',
  '#e67700',
  '#168367',
  '#1971c2',
  '#7048e8',
  '#ce3590',
  '#ffffff',
]
const fills = [
  'transparent',
  '#ffffff',
  '#dbe4ff',
  '#e5dbff',
  '#ffdeeb',
  '#ffe3e3',
  '#ffec99',
  '#b2f2bb',
  '#99e9f2',
]
function Colors({
  label,
  value,
  colors,
  change,
}: {
  label: string
  value: string
  colors: string[]
  change: (c: string) => void
}) {
  return (
    <section>
      <h3>{label}</h3>
      <div className="swatches">
        {colors.map((c) => (
          <button
            key={c}
            style={{ background: c }}
            title={label + ' ' + c}
            aria-pressed={c === value}
            onClick={() => change(c)}
          >
            {c === 'transparent' ? <Slash /> : c === value ? <Check /> : null}
          </button>
        ))}
        <label title={'Custom ' + label} className="rainbow">
          <input
            type="color"
            aria-label={'Custom ' + label}
            value={value === 'transparent' ? '#ffffff' : value}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      </div>
    </section>
  )
}
function Layers() {
  const s = useBoard()
  function shift(by: number) {
    const ids = new Set(s.selected),
      next = s.elements.slice()
    if (Math.abs(by) > 1)
      next.sort((a, b) => Math.sign(by) * (Number(ids.has(a.id)) - Number(ids.has(b.id))))
    else {
      for (let i = by > 0 ? next.length - 2 : 1; i >= 0 && i < next.length; i -= by) {
        if (ids.has(next[i].id) && !ids.has(next[i + by].id))
          [next[i], next[i + by]] = [next[i + by], next[i]]
      }
    }
    s.commit(next)
  }
  return (
    <section>
      <h3>Layers</h3>
      <div className="row">
        <button title="Send to back" onClick={() => shift(-2)}>
          <ArrowDownToLine />
        </button>
        <button title="Send backward" onClick={() => shift(-1)}>
          <ArrowDown />
        </button>
        <button title="Bring forward" onClick={() => shift(1)}>
          <ArrowUp />
        </button>
        <button title="Bring to front" onClick={() => shift(2)}>
          <ArrowUpToLine />
        </button>
      </div>
    </section>
  )
}
export default function Sidebar() {
  const [open, setOpen] = useState(() => innerWidth > 760)
  const s = useBoard(),
    ids = new Set(s.selected),
    items = s.elements.filter((e) => ids.has(e.id)),
    first = items[0]
  const { tool, restyle } = s
  const style: Style = first
    ? {
        fillColor: 'transparent',
        opacity: 100,
        strokeStyle: 'solid',
        fontFamily: 'normal',
        fontSize: '24',
        textAlign: 'left',
        ...first,
      }
    : s.style
  const boxes = items.some(isBox) || ['rectangle', 'ellipse', 'diamond'].includes(tool)
  const text = tool === 'text' || items.some((e) => e.type === 'text' || !!e.text)
  const board = (!first && tool === 'select') || tool === 'pan'
  const line = items.some(isLine)
  return (
    <aside>
      <button
        className="panel brand"
        title="Toggle properties"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal />
        <strong>NexBoard</strong>
        {open ? <ChevronUp /> : <ChevronDown />}
      </button>
      {open && (
        <div className="panel properties">
          <header>
            {board
              ? 'Canvas'
              : first
                ? items.length > 1
                  ? items.length + ' selected'
                  : first.type
                : tool}
          </header>
          {board ? (
            <>
              <Colors
                label="Background"
                value={paperColor(s)}
                colors={[
                  '#ffffff',
                  '#fafbfe',
                  '#fff9ed',
                  '#f3fbf7',
                  '#f1f5ff',
                  '#f8f3ff',
                  '#1e293b',
                  '#17191f',
                  '#000000',
                ]}
                change={(c) => s.background(c, s.grid)}
              />
              <button className="subtle" onClick={() => s.background('', s.grid)}>
                Use theme color
              </button>
              <section>
                <h3>Grid</h3>
                <div className="row">
                  {(['plain', 'dots', 'lines'] as const).map((g) => (
                    <button
                      key={g}
                      aria-pressed={s.grid === g}
                      onClick={() => s.background(s.paper, g)}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </section>
              <p>Double-click to type. Drag around objects to select them together.</p>
            </>
          ) : tool === 'eraser' ? (
            <section>
              <h3>Eraser size</h3>
              <input
                type="range"
                min="1"
                max="20"
                aria-label="Eraser size"
                value={s.eraserSize}
                onChange={(e) => useBoard.setState({ eraserSize: Number(e.target.value) })}
              />
              <p>Drag to erase objects. Undo restores the whole stroke.</p>
            </section>
          ) : (
            <>
              <Colors
                label="Stroke"
                colors={inks}
                value={style.strokeColor}
                change={(strokeColor) => restyle({ strokeColor })}
              />
              {boxes && (
                <Colors
                  label="Fill"
                  colors={fills}
                  value={style.fillColor}
                  change={(fillColor) => restyle({ fillColor })}
                />
              )}
              {(!text || items.some((e) => e.type !== 'text')) && (
                <>
                  <section>
                    <h3>Width</h3>
                    <div className="row">
                      {[1, 2, 4, 8].map((w) => (
                        <button
                          key={w}
                          title={w + ' px'}
                          aria-pressed={style.strokeWidth === w}
                          onClick={() => restyle({ strokeWidth: w })}
                        >
                          <b style={{ height: w }} />
                        </button>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h3>Stroke style</h3>
                    <div className="row">
                      {(['solid', 'dashed', 'dotted'] as const).map((v) => (
                        <button
                          key={v}
                          title={v}
                          aria-pressed={(style.strokeStyle ?? 'solid') === v}
                          onClick={() => restyle({ strokeStyle: v })}
                        >
                          <span style={{ width: 26, borderTop: '2px ' + v + ' currentColor' }} />
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}
              {text && (
                <section>
                  <h3>Text</h3>
                  <div className="row">
                    {(['normal', 'handwritten', 'serif', 'code'] as const).map((v, i) => (
                      <button
                        key={v}
                        title={v}
                        style={{ fontFamily: ['sans-serif', 'cursive', 'serif', 'monospace'][i] }}
                        aria-pressed={style.fontFamily === v}
                        onClick={() => restyle({ fontFamily: v })}
                      >
                        Aa
                      </button>
                    ))}
                  </div>
                  <div className="row">
                    {['16', '24', '32', '48'].map((v) => (
                      <button
                        key={v}
                        aria-pressed={style.fontSize === v}
                        onClick={() => restyle({ fontSize: v })}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <div className="row">
                    {(['left', 'center', 'right'] as const).map((v, i) => {
                      const Icon = [AlignLeft, AlignCenter, AlignRight][i]
                      return (
                        <button
                          key={v}
                          title={v}
                          aria-pressed={style.textAlign === v}
                          onClick={() => restyle({ textAlign: v })}
                        >
                          <Icon />
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}
              <section>
                <h3>
                  Opacity <span>{style.opacity}%</span>
                </h3>
                <input
                  aria-label="Opacity"
                  type="range"
                  value={style.opacity}
                  onChange={(e) => restyle({ opacity: Number(e.target.value) })}
                />
              </section>
              {line && (
                <>
                  <p>Drag the center dot to bend. Drag either end to reconnect.</p>
                  <button
                    className="subtle"
                    onClick={() =>
                      s.commit(
                        s.elements.map((e) =>
                          ids.has(e.id) && e.bend ? { ...e, bend: undefined } : e,
                        ),
                      )
                    }
                  >
                    Straighten
                  </button>
                </>
              )}
              {first && (
                <>
                  <Layers />
                  {items.length === 1 && (
                    <button
                      className="subtle"
                      title="Select same type (Shift+S)"
                      onClick={s.selectSimilar}
                    >
                      Select same type
                    </button>
                  )}
                  <div className="row">
                    <button title="Duplicate" onClick={s.duplicate}>
                      <Copy /> Copy
                    </button>
                    <button title="Delete selection" className="danger" onClick={s.remove}>
                      <Trash2 /> Delete
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </aside>
  )
}
