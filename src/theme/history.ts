export type History<T> = { past: T[]; present: T; future: T[]; mergeKey?: string }

const LIMIT = 100

export const initHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] })

/** Records `next` as a new undo step; consecutive commits with the same mergeKey (a drag, typing in one field) share one step. */
export function commit<T>(h: History<T>, next: T, mergeKey?: string): History<T> {
  if (JSON.stringify(next) === JSON.stringify(h.present)) return h
  if (mergeKey && mergeKey === h.mergeKey) return { ...h, present: next, future: [] }
  return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [], mergeKey }
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] }
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) }
}
