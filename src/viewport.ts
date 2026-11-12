/** Layout-pane view: zoom relative to "fit", pan in CSS px from the centred position. */
export type View = { zoom: number; x: number; y: number }

export const FIT: View = { zoom: 1, x: 0, y: 0 }
export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 8

/** View zoomed to `zoom` (clamped) so the point (px, py), relative to the stage centre, stays put on screen. */
export function zoomAt(v: View, zoom: number, px: number, py: number): View {
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
  const k = z / v.zoom
  return { zoom: z, x: px - (px - v.x) * k, y: py - (py - v.y) * k }
}
