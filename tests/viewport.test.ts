import { describe, expect, it } from 'vitest'
import { FIT, MAX_ZOOM, MIN_ZOOM, zoomAt } from '../src/viewport'

// Screen-space position of a content point c (relative to the screen centre at zoom 1) under view v.
const project = (v: { zoom: number; x: number; y: number }, cx: number, cy: number) => [v.x + cx * v.zoom, v.y + cy * v.zoom]

describe('zoomAt', () => {
  it('keeps the point under the cursor fixed', () => {
    const v0 = { zoom: 1.5, x: 40, y: -20 }
    const [px, py] = project(v0, 100, 50) // cursor over content point (100, 50)
    const v1 = zoomAt(v0, 3, px, py)
    const [qx, qy] = project(v1, 100, 50)
    expect(qx).toBeCloseTo(px)
    expect(qy).toBeCloseTo(py)
  })

  it('zooming at the centre from fit does not pan', () => {
    expect(zoomAt(FIT, 2, 0, 0)).toEqual({ zoom: 2, x: 0, y: 0 })
  })

  it('clamps zoom to its limits', () => {
    expect(zoomAt(FIT, 100, 0, 0).zoom).toBe(MAX_ZOOM)
    expect(zoomAt(FIT, 0.001, 0, 0).zoom).toBe(MIN_ZOOM)
  })
})
