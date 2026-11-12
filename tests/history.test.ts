import { describe, expect, it } from 'vitest'
import { commit, initHistory, redo, undo } from '../src/theme/history'

describe('history', () => {
  it('undoes and redoes', () => {
    let h = commit(commit(initHistory(1), 2), 3)
    h = undo(undo(h))
    expect(h.present).toBe(1)
    h = redo(h)
    expect(h.present).toBe(2)
    expect(h.future).toEqual([3])
  })

  it('merges commits that share a mergeKey into one step', () => {
    let h = initHistory('a')
    for (const s of ['ab', 'abc', 'abcd']) h = commit(h, s, 'typing')
    expect(h.past).toEqual(['a'])
    expect(undo(h).present).toBe('a')
  })

  it('starts a new step after undo even with the same key', () => {
    const h = commit(undo(commit(initHistory(0), 1, 'k')), 2, 'k')
    expect(h.past).toEqual([0])
    expect(h.future).toEqual([])
  })

  it('skips commits that change nothing', () => {
    const h = initHistory({ x: 1 })
    expect(commit(h, { x: 1 })).toBe(h)
  })

  it('does nothing at the ends of the stack', () => {
    const h = initHistory(0)
    expect(undo(h)).toBe(h)
    expect(redo(h)).toBe(h)
  })
})
