import type { Box } from './model'

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
export type DragMode = 'move' | Handle

const STEP = 1 // snap grid, percent; GRUB only takes whole percents
const snap = (v: number) => Math.round(v / STEP) * STEP
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Box after dragging by (dx, dy) percent: snapped to the grid, kept on screen, never smaller than one step. */
export function dragBox(b: Box, mode: DragMode, dx: number, dy: number): Box {
  let { left, top, width, height } = b
  if (mode === 'move') {
    left = clamp(snap(left + dx), 0, 100 - width)
    top = clamp(snap(top + dy), 0, 100 - height)
    return { left, top, width, height }
  }
  const right = left + width
  const bottom = top + height
  if (mode.includes('w')) left = clamp(snap(left + dx), 0, right - STEP)
  if (mode.includes('n')) top = clamp(snap(top + dy), 0, bottom - STEP)
  width = mode.includes('e') ? clamp(snap(right + dx), left + STEP, 100) - left : right - left
  height = mode.includes('s') ? clamp(snap(bottom + dy), top + STEP, 100) - top : bottom - top
  return { left, top, width, height }
}
