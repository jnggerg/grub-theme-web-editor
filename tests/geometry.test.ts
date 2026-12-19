import { describe, expect, it } from 'vitest'
import { dragBox } from '../src/theme/geometry'

const b = { left: 10, top: 10, width: 20, height: 20 }

describe('dragBox', () => {
  it('moves and snaps to 1%', () => {
    expect(dragBox(b, 'move', 0.4, 0.6)).toEqual({ left: 10, top: 11, width: 20, height: 20 })
    expect(dragBox(b, 'move', 5.1, -2.9)).toEqual({ left: 15, top: 7, width: 20, height: 20 })
  })

  it('keeps a moved box on screen', () => {
    expect(dragBox(b, 'move', -50, 500)).toEqual({ left: 0, top: 80, width: 20, height: 20 })
  })

  it('resizes from the east/south edges', () => {
    expect(dragBox(b, 'se', 5, 100)).toEqual({ left: 10, top: 10, width: 25, height: 90 })
  })

  it('resizes from the west/north edges, keeping the opposite edge fixed', () => {
    expect(dragBox(b, 'nw', -4, 6)).toEqual({ left: 6, top: 16, width: 24, height: 14 })
  })

  it('never shrinks below one snap step or flips', () => {
    expect(dragBox(b, 'w', 50, 0)).toEqual({ left: 29, top: 10, width: 1, height: 20 })
    expect(dragBox(b, 'e', -50, 0)).toEqual({ left: 10, top: 10, width: 1, height: 20 })
  })

  it('ignores the axis a side handle does not control', () => {
    expect(dragBox(b, 'e', 1, 30)).toEqual({ left: 10, top: 10, width: 21, height: 20 })
  })
})
