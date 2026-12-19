import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'

type Offset = { x: number; y: number }
type Saved = { offset: Offset; collapsed: boolean }

export type PanelControls = {
  /** Spread on the element that drags the panel. */
  grip: HTMLAttributes<HTMLElement>
  collapse: () => void
}

type Props = {
  /** localStorage key suffix for position + collapsed state. */
  id: string
  /** What to show while collapsed; `expand` is a click handler, `offset` the panel's drag offset. */
  renderCollapsed: (c: { expand: (e: { stopPropagation: () => void }) => void; offset: Offset }) => ReactNode
  /** Positions the panel at its home spot; dragging offsets it from there. */
  className: string
  children: (c: PanelControls) => ReactNode
}

const ZERO: Offset = { x: 0, y: 0 }
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation()

function load(key: string): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (s && Number.isFinite(s.offset?.x) && Number.isFinite(s.offset?.y)) return { offset: s.offset, collapsed: !!s.collapsed }
  } catch {
    // blocked or corrupt storage: use defaults
  }
  return { offset: ZERO, collapsed: false }
}

/** Offset that keeps rect `r` (currently drawn at `o`) inside `pane`. */
function clampInto(o: Offset, r: DOMRect, pane: DOMRect): Offset {
  const fix = (lo: number, hi: number) => Math.max(lo, Math.min(0, hi)) // shift needed; prefers the top/left edge if it doesn't fit
  return { x: o.x + fix(pane.left - r.left, pane.right - r.right), y: o.y + fix(pane.top - r.top, pane.bottom - r.bottom) }
}

/** A panel floating over its positioned parent: draggable by its grip, collapsible into an edge tab. */
export function FloatingPanel({ id, className, children, renderCollapsed }: Props) {
  const key = `grubeditor.panel.${id}`
  const [state, setState] = useState(() => load(key))
  const ref = useRef<HTMLDivElement>(null)
  const { offset, collapsed } = state

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      // not critical: position just won't survive a reload
    }
  }, [key, state])

  // Pull the panel back inside when the window shrinks or its content grows.
  useEffect(() => {
    const el = ref.current
    const pane = el?.offsetParent
    if (!el || !pane) return
    const ro = new ResizeObserver(() =>
      setState(s => {
        const o = clampInto(s.offset, el.getBoundingClientRect(), pane.getBoundingClientRect())
        return o.x === s.offset.x && o.y === s.offset.y ? s : { ...s, offset: o }
      }),
    )
    ro.observe(el)
    ro.observe(pane)
    return () => ro.disconnect()
  }, [collapsed])

  const grip: HTMLAttributes<HTMLElement> = {
    title: 'Drag to move · double-click to reset',
    className: 'cursor-grab touch-none select-none active:cursor-grabbing',
    onDoubleClick: () => setState(s => ({ ...s, offset: ZERO })),
    onPointerDown: e => {
      const el = e.currentTarget.closest<HTMLElement>('[data-floating-panel]')
      const pane = el?.offsetParent?.getBoundingClientRect()
      if (e.button !== 0 || !el || !pane) return
      e.preventDefault()
      const r0 = el.getBoundingClientRect()
      const { clientX: x0, clientY: y0 } = e
      const o0 = offset
      const target = e.currentTarget
      target.setPointerCapture(e.pointerId)
      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - x0
        const dy = ev.clientY - y0
        const moved = new DOMRect(r0.x + dx, r0.y + dy, r0.width, r0.height)
        setState(s => ({ ...s, offset: clampInto({ x: o0.x + dx, y: o0.y + dy }, moved, pane) }))
      }
      const end = () => {
        target.removeEventListener('pointermove', move)
        target.removeEventListener('pointerup', end)
        target.removeEventListener('pointercancel', end)
      }
      target.addEventListener('pointermove', move)
      target.addEventListener('pointerup', end)
      target.addEventListener('pointercancel', end)
    },
  }

  if (collapsed) return renderCollapsed({ expand: e => (stop(e), setState(s => ({ ...s, collapsed: false }))), offset })

  return (
    <div
      ref={ref}
      data-floating-panel
      className={`absolute z-10 ${className}`}
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      onClick={stop}
    >
      {children({ grip, collapse: () => setState(s => ({ ...s, collapsed: true })) })}
    </div>
  )
}
