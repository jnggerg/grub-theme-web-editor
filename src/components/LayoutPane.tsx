import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { FIELDS, GLOBAL_FIELDS, type Field } from '../theme/fields'
import { dragBox, type DragMode, type Handle } from '../theme/geometry'
import type { Box, Component, NewType, Resolution, Theme, Value } from '../theme/model'

type Props = {
  theme: Theme
  resolution: Resolution
  selected: number | null
  onSelect: (i: number | null) => void
  onAdd: (type: NewType) => void
  onRemove: (i: number) => void
  onBoxChange: (i: number, box: Box, mergeKey?: string) => void
  onPropChange: (i: number, key: string, value: Value | undefined) => void
  onGlobalChange: (key: string, value: Value | undefined) => void
  onReset: () => void
}

// shortcut: image (needs the asset manager) and containers (vbox/hbox/canvas nesting) are not implemented yet.
const TOOLS: { icon: string; label: string; type?: NewType }[] = [
  { icon: '≡', label: 'Boot menu', type: 'boot_menu' },
  { icon: 'T', label: 'Label', type: 'label' },
  { icon: '▣', label: 'Image (needs asset manager)' },
  { icon: '▭', label: 'Progress bar', type: 'progress_bar' },
  { icon: '◌', label: 'Circular progress', type: 'circular_progress' },
  { icon: '⊟', label: 'Container (not implemented yet)' },
]

const NAMES: Record<Component['type'], string> = {
  boot_menu: 'Boot menu',
  label: 'Label',
  image: 'Image',
  progress_bar: 'Progress bar',
  circular_progress: 'Circular progress',
  vbox: 'Vertical box',
  hbox: 'Horizontal box',
  canvas: 'Canvas',
}

const HANDLES: { h: Handle; cls: string }[] = [
  { h: 'nw', cls: '-top-[5px] -left-[5px] cursor-nwse-resize' },
  { h: 'n', cls: '-top-[5px] left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { h: 'ne', cls: '-top-[5px] -right-[5px] cursor-nesw-resize' },
  { h: 'e', cls: 'top-1/2 -right-[5px] -translate-y-1/2 cursor-ew-resize' },
  { h: 'se', cls: '-right-[5px] -bottom-[5px] cursor-nwse-resize' },
  { h: 's', cls: '-bottom-[5px] left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { h: 'sw', cls: '-bottom-[5px] -left-[5px] cursor-nesw-resize' },
  { h: 'w', cls: 'top-1/2 -left-[5px] -translate-y-1/2 cursor-ew-resize' },
]

const pos = (b: Box) => ({ left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` })
const tag = (c: Component) => String(c.props.id ?? c.props.text ?? '')
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation()

export function LayoutPane(p: Props) {
  const { theme, resolution, selected } = p
  const screen = useRef<HTMLDivElement>(null)
  const sel = selected === null ? null : theme.components[selected]

  function startDrag(e: ReactPointerEvent, i: number, mode: DragMode) {
    if (e.button !== 0 || !screen.current) return
    e.stopPropagation()
    p.onSelect(i)
    const rect = screen.current.getBoundingClientRect()
    const start = theme.components[i].box
    const { clientX: x0, clientY: y0 } = e
    const key = `drag:${i}:${e.timeStamp}` // one undo step per drag
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const move = (ev: PointerEvent) =>
      p.onBoxChange(i, dragBox(start, mode, ((ev.clientX - x0) / rect.width) * 100, ((ev.clientY - y0) / rect.height) * 100), key)
    const end = () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
      el.removeEventListener('pointercancel', end)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }

  return (
    <section
      aria-label="Layout"
      className="relative flex items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas
        bg-[linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)]
        bg-size-[24px_24px]"
      onClick={() => p.onSelect(null)}
    >
      <div className="absolute top-3 left-3.5 flex gap-2.5 font-mono text-[10.5px] text-ink-muted">
        <span className="tracking-[.06em] text-ink">LAYOUT</span>
        <span>snap 0.25%</span>
      </div>

      <div
        role="toolbar"
        aria-orientation="vertical"
        className="absolute top-1/2 left-3 z-10 flex -translate-y-1/2 flex-col gap-1 rounded-[10px] border border-line
          bg-panel p-1.5 font-mono shadow-[0_10px_30px_rgba(0,0,0,.45)]"
        onClick={stop}
      >
        {TOOLS.map(t => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            aria-label={t.label}
            disabled={!t.type}
            onClick={() => t.type && p.onAdd(t.type)}
            className="flex size-9 items-center justify-center rounded-md text-ink-soft hover:bg-chip disabled:opacity-35 disabled:hover:bg-transparent"
          >
            {t.icon}
          </button>
        ))}
        <span className="mx-1 my-0.5 h-px bg-line" />
        <button
          type="button"
          title="Theme settings"
          aria-label="Theme settings"
          onClick={() => p.onSelect(null)}
          className={`flex size-9 items-center justify-center rounded-md text-[10px] ${sel ? 'text-ink-muted hover:bg-chip' : 'bg-chip text-ink'}`}
        >
          img
        </button>
      </div>

      <div
        ref={screen}
        className="relative ml-10 w-[min(470px,75%)] touch-none border-[1.5px] border-line-strong select-none"
        style={{ aspectRatio: `${resolution.width} / ${resolution.height}`, background: String(theme.global['desktop-color'] ?? '#000') }}
      >
        <div className="absolute inset-x-0 -top-[18px] text-center font-mono text-[10px] text-ink-muted">{resolution.width}</div>
        {theme.components.map((c, i) => {
          const isSel = i === selected
          return (
            <button
              key={i}
              type="button"
              aria-label={`${NAMES[c.type]}${tag(c) && ` ${tag(c)}`}`}
              aria-pressed={isSel}
              className={`absolute flex cursor-move items-center border pl-1 text-left font-mono text-[9px] leading-none whitespace-nowrap ${
                isSel ? 'z-[1] border-[1.5px] border-accent bg-accent/6' : 'overflow-hidden border-dashed border-white/30 text-ink-muted hover:border-white/60'
              }`}
              style={pos(c.box)}
              onPointerDown={e => startDrag(e, i, 'move')}
              onClick={e => (stop(e), p.onSelect(i))}
            >
              {!isSel && c.box.height >= 4 && `${c.type}${tag(c) && ` · ${tag(c)}`}`}
              {isSel && <SelectedChrome c={c} resolution={resolution} onHandle={(e, h) => startDrag(e, i, h)} />}
            </button>
          )
        })}
      </div>

      {sel && selected !== null ? (
        <Inspector
          title={NAMES[sel.type]}
          subtitle={`+ ${sel.type} #${selected + 1}`}
          fields={'children' in sel ? [] : FIELDS[sel.type]}
          values={sel.props}
          onChange={(k, v) => p.onPropChange(selected, k, v)}
          box={sel.box}
          onBoxChange={box => p.onBoxChange(selected, box, `box:${selected}`)}
          action={{ label: 'Delete', onClick: () => p.onRemove(selected) }}
        />
      ) : (
        <Inspector
          title="Theme"
          subtitle="global properties"
          fields={GLOBAL_FIELDS}
          values={theme.global}
          onChange={p.onGlobalChange}
          action={{ label: 'Reset to default', onClick: p.onReset }}
        />
      )}
    </section>
  )
}

function SelectedChrome({ c, resolution, onHandle }: { c: Component; resolution: Resolution; onHandle: (e: ReactPointerEvent, h: Handle) => void }) {
  const px = `${Math.round((c.box.width / 100) * resolution.width)}×${Math.round((c.box.height / 100) * resolution.height)}`
  return (
    <>
      {c.type === 'boot_menu' && (
        <span className="absolute inset-1.5 flex flex-col gap-1 overflow-hidden">
          <span className="h-3.5 flex-none bg-accent/28" />
          {[0, 1, 2].map(i => <span key={i} className="h-3.5 flex-none border border-dashed border-accent/35" />)}
        </span>
      )}
      <span className="absolute bottom-full -left-0.5 mb-[3px] bg-accent px-[5px] py-px font-mono text-[9px] text-accent-ink">
        {c.type} · {px}
      </span>
      {HANDLES.map(({ h, cls }) => (
        <span
          key={h}
          aria-hidden
          className={`absolute size-[9px] border-[1.5px] border-accent bg-white ${cls}`}
          onPointerDown={e => onHandle(e, h)}
        />
      ))}
    </>
  )
}

type InspectorProps = {
  title: string
  subtitle: string
  fields: Field[]
  values: Record<string, Value>
  onChange: (key: string, value: Value | undefined) => void
  box?: Box
  onBoxChange?: (b: Box) => void
  action: { label: string; onClick: () => void }
}

function Inspector({ title, subtitle, fields, values, onChange, box, onBoxChange, action }: InspectorProps) {
  const row = (f: Field) => <FieldRow key={f.key} field={f} value={values[f.key]} onChange={v => onChange(f.key, v)} />
  return (
    <div
      className="absolute right-3.5 bottom-3.5 z-10 flex max-h-[calc(100%-1.75rem)] w-64 flex-col gap-2.5 overflow-y-auto rounded-[10px] border border-line bg-panel p-3.5 shadow-[0_14px_36px_rgba(0,0,0,.5)]"
      onClick={stop}
    >
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">{title}</span>
        <span className="font-mono text-[10px] text-ink-muted">{subtitle}</span>
      </div>
      {box && onBoxChange && (
        <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
          {(Object.keys(box) as (keyof Box)[]).map(k => (
            <label key={k} className="flex items-center gap-1 rounded border border-line bg-field px-2 py-1.5">
              <span className="text-ink-muted">{k}</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.25}
                value={box[k]}
                onChange={e => !Number.isNaN(e.target.valueAsNumber) && onBoxChange({ ...box, [k]: e.target.valueAsNumber })}
                className="w-full min-w-0 [appearance:textfield] bg-transparent text-right outline-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span>%</span>
            </label>
          ))}
        </div>
      )}
      {fields.filter(f => f.basic).map(row)}
      <details className="border-t border-line pt-2">
        <summary className="cursor-pointer text-[11px] text-ink-muted">All properties</summary>
        <div className="mt-2 flex flex-col gap-2">{fields.filter(f => !f.basic).map(row)}</div>
      </details>
      <button type="button" onClick={action.onClick} className="rounded-[5px] border border-[#3a2d2d] py-1.5 text-[11px] text-[#d9a3a3] hover:bg-[#3a2d2d]">
        {action.label}
      </button>
    </div>
  )
}

const control = 'h-6 w-[140px] rounded border border-line bg-field px-1.5 font-mono text-[11px] outline-none focus:border-accent'
// GRUB's theme parser can't escape these, so they're dropped as you type.
const clean = (s: string) => s.replace(/["\r\n]/g, '')

function FieldRow({ field, value, onChange }: { field: Field; value: Value | undefined; onChange: (v: Value | undefined) => void }) {
  const { key, kind, options } = field
  let input
  if (kind === 'color') {
    const hex = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'
    input = (
      <span className="flex w-[140px] items-center gap-1">
        <input type="color" aria-label={key} value={hex} onChange={e => onChange(e.target.value)} className="h-6 w-8 cursor-pointer bg-transparent" />
        <span className="flex-1 font-mono text-[11px]">{value === undefined ? '—' : String(value)}</span>
        {value !== undefined && (
          <button type="button" aria-label={`Clear ${key}`} onClick={() => onChange(undefined)} className="text-ink-muted hover:text-ink">
            ×
          </button>
        )}
      </span>
    )
  } else if (kind === 'select' || kind === 'bool') {
    const opts = kind === 'bool' ? ['true', 'false'] : (options ?? [])
    input = (
      <select
        aria-label={key}
        value={value === undefined ? '' : String(value)}
        onChange={e => onChange(e.target.value === '' ? undefined : kind === 'bool' ? e.target.value === 'true' : e.target.value)}
        className={control}
      >
        <option value="">default</option>
        {opts.map(o => <option key={o}>{o}</option>)}
      </select>
    )
  } else if (kind === 'number') {
    input = (
      <input
        type="number"
        aria-label={key}
        value={value === undefined ? '' : String(value)}
        onChange={e => !e.target.validity.badInput && onChange(Number.isNaN(e.target.valueAsNumber) ? undefined : e.target.valueAsNumber)}
        className={control}
      />
    )
  } else {
    input = (
      <input
        type="text"
        aria-label={key}
        value={value === undefined ? '' : String(value)}
        onChange={e => onChange(clean(e.target.value) || undefined)}
        className={control}
      />
    )
  }
  return (
    <div className="flex items-center gap-1.5">
      <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-muted" title={key}>{key}</span>
      {input}
    </div>
  )
}
