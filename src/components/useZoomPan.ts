import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import { FIT, zoomAt } from '../viewport'

const KEY_STEP = 1.25
const inField = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, select, textarea')
/** Empty grid around the screen: not the screen, a panel or a control. */
const onBackground = (t: EventTarget | null) =>
  t instanceof Element && !t.closest('[data-no-pan], [data-floating-panel], button, input, select')
const DRAG_THRESHOLD = 3 // px; less than this is a click (deselect), not a pan

/**
 * Zoom/pan for the layout pane. While the pointer is over `pane`:
 * Ctrl+wheel / pinch and Ctrl +/−/0 zoom the editor instead of the page; wheel pans; dragging the background,
 * Space+drag or middle-drag pans.
 * `stage` is the element the screen is centred in; zoom anchors are measured from its centre.
 */
// shortcut: pan isn't clamped, so the screen can be panned out of view; reset (Ctrl+0 / readout) brings it back.
export function useZoomPan(pane: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>) {
  const [view, setView] = useState(FIT)
  const [spaceHeld, setSpaceHeld] = useState(false)
  const hover = useRef(false)
  const panned = useRef(false)

  const zoomBy = (factor: number, clientX?: number, clientY?: number) => {
    const r = stage.current?.getBoundingClientRect()
    if (!r) return
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    setView(v => zoomAt(v, v.zoom * factor, (clientX ?? cx) - cx, (clientY ?? cy) - cy))
  }

  useEffect(() => {
    const el = pane.current
    if (!el) return
    // Non-passive so preventDefault can stop the browser's own zoom / scroll.
    const onWheel = (e: WheelEvent) => {
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
      const dx = e.deltaX * unit
      const dy = e.deltaY * unit
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        zoomBy(Math.exp(-dy * 0.002), e.clientX, e.clientY)
      } else if (!(e.target as Element).closest('[data-floating-panel]')) {
        e.preventDefault()
        const horizontal = e.shiftKey && !dx
        setView(v => ({ ...v, x: v.x - (horizontal ? dy : dx), y: v.y - (horizontal ? 0 : dy) }))
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hover.current) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && (e.key === '+' || e.key === '=')) zoomBy(KEY_STEP)
      else if (mod && (e.key === '-' || e.key === '_')) zoomBy(1 / KEY_STEP)
      else if (mod && e.key === '0') setView(FIT)
      else if (e.key === ' ' && !inField(e.target)) setSpaceHeld(true)
      else return
      e.preventDefault()
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== ' ') return
      setSpaceHeld(false)
      if (!inField(e.target)) e.preventDefault() // don't let Space "click" a focused button
    }
    const release = () => setSpaceHeld(false)
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', release)
    return () => {
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
    }
  })

  /** Spread on the pane. Runs in the capture phase so a pan never reaches element drag handlers. */
  const paneHandlers = {
    onPointerEnter: () => (hover.current = true),
    onPointerLeave: () => (hover.current = false),
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const force = e.button === 1 || (e.button === 0 && spaceHeld)
      if (!force && !(e.button === 0 && onBackground(e.target))) return
      e.preventDefault()
      e.stopPropagation()
      const target = e.currentTarget as HTMLElement
      const { clientX: x0, clientY: y0 } = e
      const v0 = view
      target.setPointerCapture(e.pointerId)
      let moved = false
      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - x0
        const dy = ev.clientY - y0
        if (!moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        moved = true
        setView({ ...v0, x: v0.x + dx, y: v0.y + dy })
      }
      const end = () => {
        panned.current = e.button === 0 && (force || moved) // swallow the click that follows a left-button pan
        target.removeEventListener('pointermove', move)
        target.removeEventListener('pointerup', end)
        target.removeEventListener('pointercancel', end)
      }
      target.addEventListener('pointermove', move)
      target.addEventListener('pointerup', end)
      target.addEventListener('pointercancel', end)
    },
    onClickCapture: (e: ReactMouseEvent) => {
      if (!panned.current) return
      panned.current = false
      e.stopPropagation()
    },
  }

  return { view, reset: () => setView(FIT), spaceHeld, paneHandlers }
}
