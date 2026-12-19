import { useEffect, useState } from 'react'
import { LayoutPane, type Selection } from './components/LayoutPane'
import { RenderPane } from './components/RenderPane'
import { Segmented } from './components/Segmented'
import { TopBar, type WindowMode } from './components/TopBar'
import { dragBox } from './theme/geometry'
import { commit, initHistory, redo, undo } from './theme/history'
import { defaultTheme, newComponent, RESOLUTIONS, type Box, type Component, type NewType, type Theme, type Value } from './theme/model'
import { toThemeTxt } from './theme/toThemeTxt'

const STORAGE_KEY = 'grubeditor.theme'

function loadTheme(): Theme {
  try {
    const t = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (t && typeof t.name === 'string' && t.global && typeof t.global === 'object' && Array.isArray(t.components)) return t
  } catch {
    // unreadable or blocked storage: start from the default
  }
  return defaultTheme
}

const setProp = (props: Record<string, Value>, key: string, value: Value | undefined) => {
  const next = { ...props }
  if (value === undefined) delete next[key]
  else next[key] = value
  return next
}

export default function App() {
  const [history, setHistory] = useState(() => initHistory(loadTheme()))
  const theme = history.present
  const [selected, setSelected] = useState<Selection>(null)
  const [resolution, setResolution] = useState(RESOLUTIONS[1])
  const [showTxt, setShowTxt] = useState(false)
  const [windowMode, setWindowMode] = useState<WindowMode>('split')
  const [fullPane, setFullPane] = useState<'editor' | 'grub'>('editor')
  const [fade, setFade] = useState(false) // only the Editor/GRUB toggle animates; entering full view snaps
  const setMode = (m: WindowMode) => {
    setWindowMode(m)
    setFullPane('editor')
    setFade(false)
  }
  const full = windowMode === 'full'
  // Panes stay mounted when hidden so the GRUB VM and editor view state survive the switch.
  // In full view both share one cell and crossfade; `invisible` also takes the hidden one out of clicks and tab order.
  const show = (pane: typeof fullPane) =>
    `grid min-h-0 min-w-0 ${
      full
        ? `col-start-1 row-start-1 ${fade ? 'transition-[opacity,visibility] duration-150 motion-reduce:transition-none' : ''} ${fullPane === pane ? '' : 'invisible opacity-0'}`
        : ''
    }`
  const current = typeof selected === 'number' ? theme.components[selected] : undefined

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(theme))
    } catch {
      // storage full or blocked: the theme still lives in memory
    }
  }, [theme])

  const change = (fn: (t: Theme) => Theme, mergeKey?: string) => setHistory(h => commit(h, fn(h.present), mergeKey))
  const setComponents = (fn: (cs: Component[]) => Component[], mergeKey?: string) =>
    change(t => ({ ...t, components: fn(t.components) }), mergeKey)
  const updateAt = (i: number, fn: (c: Component) => Component, mergeKey?: string) =>
    setComponents(cs => cs.map((c, j) => (j === i ? fn(c) : c)), mergeKey)

  const add = (type: NewType) => {
    setComponents(cs => [...cs, newComponent(type)])
    setSelected(theme.components.length)
  }
  const remove = (i: number) => {
    setComponents(cs => cs.filter((_, j) => j !== i))
    setSelected(null)
  }
  const duplicate = (i: number) => {
    setComponents(cs => {
      const copy = structuredClone(cs[i])
      copy.box = dragBox(copy.box, 'move', 1, 1)
      return [...cs.slice(0, i + 1), copy, ...cs.slice(i + 1)]
    })
    setSelected(i + 1)
  }
  const setBox = (i: number, box: Box, mergeKey?: string) => updateAt(i, c => ({ ...c, box }), mergeKey)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea')) return // let fields keep their own keys
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      if (mod && key === 'z') setHistory(e.shiftKey ? redo : undo)
      else if (mod && key === 'y') setHistory(redo)
      else if (e.key === 'Escape') setSelected(null)
      else if (typeof selected !== 'number' || !current) return
      else if (mod && key === 'd') duplicate(selected)
      else if (e.key === 'Delete' || e.key === 'Backspace') remove(selected)
      else if (e.key.startsWith('Arrow')) {
        const step = e.shiftKey ? 5 : 1
        const dx = { ArrowLeft: -step, ArrowRight: step }[e.key] ?? 0
        const dy = { ArrowUp: -step, ArrowDown: step }[e.key] ?? 0
        setBox(selected, dragBox(current.box, 'move', dx, dy), `nudge:${selected}`)
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  let themeTxt: string
  try {
    themeTxt = toThemeTxt(theme)
  } catch (err) {
    themeTxt = `# ${(err as Error).message}`
  }

  return (
    <div className="flex h-full flex-col">
      <TopBar name={theme.name} onThemeTxt={() => setShowTxt(s => !s)} mode={windowMode} onMode={setMode} />
      <main
        className={`relative grid min-h-0 flex-1 p-3.5 ${full ? 'grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_14px_minmax(0,1fr)]'}`}
      >
        {full && (
          // Floats over the pane's top edge, centred, where neither pane header has content.
          <div className="absolute top-3.5 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-md shadow-lg shadow-black/50">
            <Segmented
              label="Shown pane"
              options={[
                { value: 'editor' as const, label: 'Editor' },
                { value: 'grub' as const, label: 'GRUB' },
              ]}
              value={fullPane}
              onChange={pane => {
                setFullPane(pane)
                setFade(true)
              }}
            />
          </div>
        )}
        <div className={show('editor')}>
          <LayoutPane
            theme={theme}
            resolution={resolution}
            selected={typeof selected === 'number' && !current ? null : selected}
            onSelect={setSelected}
            onAdd={add}
            onRemove={remove}
            onBoxChange={setBox}
            onPropChange={(i, key, value) => updateAt(i, c => ({ ...c, props: setProp(c.props, key, value) }), `prop:${i}:${key}`)}
            onGlobalChange={(key, value) => change(t => ({ ...t, global: setProp(t.global, key, value) }), `global:${key}`)}
            onReset={() => change(() => defaultTheme)}
          />
        </div>
        {!full && (
          <div className="flex items-center justify-center" aria-hidden>
            <span className="h-11 w-1 rounded-sm bg-[#3a3d41]" />
          </div>
        )}
        <div className={show('grub')}>
          <RenderPane theme={theme} resolution={resolution} onResolution={setResolution} />
        </div>
      </main>
      {showTxt && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60" onClick={() => setShowTxt(false)}>
          <pre
            className="max-h-[80vh] w-140 overflow-auto rounded-lg border border-line bg-panel p-4 font-mono text-xs"
            onClick={e => e.stopPropagation()}
          >
            {themeTxt}
          </pre>
        </div>
      )}
    </div>
  )
}
