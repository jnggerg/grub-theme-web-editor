import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { FIELDS, GLOBAL_FIELDS, type Field } from '../theme/fields'
import { FloatingPanel } from './FloatingPanel'
import { useZoomPan } from './useZoomPan'
import { dragBox, type DragMode, type Handle } from '../theme/geometry'
import type { Box, Component, NewType, Resolution, Theme, Value } from '../theme/model'

/** A component index, the theme's global settings, or nothing (inspector hidden). */
export type Selection = number | 'theme' | null

type Props = {
  theme: Theme
  resolution: Resolution
  selected: Selection
  onSelect: (s: Selection) => void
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
  { h: 'nw', cls: '-top-1.25 -left-1.25 cursor-nwse-resize' },
  { h: 'n', cls: '-top-1.25 left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { h: 'ne', cls: '-top-1.25 -right-1.25 cursor-nesw-resize' },
  { h: 'e', cls: 'top-1/2 -right-1.25 -translate-y-1/2 cursor-ew-resize' },
  { h: 'se', cls: '-right-1.25 -bottom-1.25 cursor-nwse-resize' },
  { h: 's', cls: '-bottom-1.25 left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { h: 'sw', cls: '-bottom-1.25 -left-1.25 cursor-nesw-resize' },
  { h: 'w', cls: 'top-1/2 -left-1.25 -translate-y-1/2 cursor-ew-resize' },
]

const pos = (b: Box) => ({ left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` })
const tag = (c: Component) => String(c.props.id ?? c.props.text ?? '')
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation()

export function LayoutPane(p: Props) {
  const { theme, resolution, selected } = p
  const screen = useRef<HTMLDivElement>(null)
  const pane = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const { view, reset, spaceHeld, paneHandlers } = useZoomPan(pane, stage)
  const sel = typeof selected === 'number' ? theme.components[selected] : undefined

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
      ref={pane}
      aria-label="Layout"
      className={`relative flex items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas
        bg-[linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)]
        bg-size-[24px_24px] ${spaceHeld ? 'cursor-grab [&_*]:cursor-grab!' : ''}`}
      onClick={() => p.onSelect(null)}
      {...paneHandlers}
    >
      <div className="absolute top-3 left-3.5 z-10 flex items-center gap-2.5 font-mono text-2xs text-ink-muted">
        <span className="tracking-[.06em] text-ink">LAYOUT</span>
        <span>snap 1%</span>
        <button
          type="button"
          title="Zoom (Ctrl+wheel, Ctrl +/−) · click to fit (Ctrl+0)"
          aria-label={`Zoom ${Math.round(view.zoom * 100)}%, reset to fit`}
          onClick={e => (stop(e), reset())}
          className="rounded px-1.5 py-0.5 tabular-nums hover:bg-chip hover:text-ink"
        >
          {Math.round(view.zoom * 100)}%
        </button>
      </div>

      <FloatingPanel
        id="toolbar"
        className="top-1/2 left-3 -translate-y-1/2"
        renderCollapsed={({ expand }) => (
          // Half-pill bump on the pane's left border, same colour as the border.
          <button
            type="button"
            title="Show tools"
            aria-label="Show tools"
            aria-expanded={false}
            onClick={expand}
            className="group absolute top-1/2 left-0 z-10 flex h-14 w-3.5 -translate-y-1/2 items-center justify-center rounded-r-full bg-line hover:w-4 hover:bg-line-strong"
          >
            <span aria-hidden className="text-sm leading-none text-ink-soft group-hover:text-ink">
              ›
            </span>
          </button>
        )}
      >
        {({ grip, collapse }) => (
          <div
            role="toolbar"
            aria-orientation="vertical"
            className="flex flex-col gap-1 rounded-[10px] border border-line bg-panel p-1.5 font-mono shadow-[0_10px_30px_rgba(0,0,0,.45)]"
          >
            <span
              {...grip}
              aria-hidden
              className={`${grip.className} flex h-4 items-center justify-center text-xs text-ink-muted hover:text-ink`}
            >
              ⠿
            </span>
            {TOOLS.map(t => (
              <button
                key={t.label}
                type="button"
                title={t.label}
                aria-label={t.label}
                disabled={!t.type}
                onClick={() => t.type && p.onAdd(t.type)}
                className="flex size-9 items-center justify-center rounded-md text-base text-ink-soft hover:bg-chip disabled:opacity-35 disabled:hover:bg-transparent"
              >
                {t.icon}
              </button>
            ))}
            <span className="mx-1 my-0.5 h-px bg-line" />
            <button
              type="button"
              title="Theme settings"
              aria-label="Theme settings"
              onClick={() => p.onSelect('theme')}
              className={`flex size-9 items-center justify-center rounded-md text-2xs ${selected === 'theme' ? 'bg-chip text-ink' : 'text-ink-muted hover:bg-chip'}`}
            >
              img
            </button>
            <span className="mx-1 my-0.5 h-px bg-line" />
            <button
              type="button"
              title="Collapse tools"
              aria-label="Collapse tools"
              aria-expanded
              onClick={collapse}
              className="flex h-7 items-center text-base justify-center rounded-md text-ink-muted hover:bg-chip hover:text-ink"
            >
              ⇐
            </button>
          </div>
        )}
      </FloatingPanel>

      {/* Fills the pane between the rail and the edges; the screen keeps the resolution's aspect ratio. */}
      <div className="absolute inset-0 cursor-grab pt-10 pr-6 pb-6 pl-19 active:cursor-grabbing">
        <div ref={stage} className="flex size-full items-center justify-center [container-type:size]">
          <div
            ref={screen}
            data-no-pan
            onClick={e => (stop(e), p.onSelect('theme'))}
            className="relative cursor-default touch-none border-[1.5px] border-line-strong select-none"
            style={{
              aspectRatio: `${resolution.width} / ${resolution.height}`,
              // Zoom resizes the box rather than CSS-scaling it, so handles and tags keep their size.
              width: `calc(min(100cqw, 100cqh * ${resolution.width / resolution.height}) * ${view.zoom})`,
              flex: 'none',
              transform: `translate(${view.x}px, ${view.y}px)`,
              background: String(theme.global['desktop-color'] ?? '#000'),
            }}
          >
            <div className="absolute inset-x-0 -top-5 text-center font-mono text-2xs text-ink-muted">{resolution.width}</div>
            {theme.components.map((c, i) => {
              const isSel = i === selected
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`${NAMES[c.type]}${tag(c) && ` ${tag(c)}`}`}
                  aria-pressed={isSel}
                  className={`absolute flex cursor-move items-center border pl-1 text-left font-mono text-3xs leading-none whitespace-nowrap ${
                    isSel
                      ? 'z-[1] border-[1.5px] border-accent bg-accent/6'
                      : 'overflow-hidden border-dashed border-white/30 text-ink-muted hover:border-white/60'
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
        </div>
      </div>

      {sel && typeof selected === 'number' ? (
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
        selected === 'theme' && (
          <Inspector
            title="Theme"
            subtitle="global properties"
            fields={GLOBAL_FIELDS}
            values={theme.global}
            onChange={p.onGlobalChange}
            action={{ label: 'Reset to default', onClick: p.onReset }}
          />
        )
      )}
    </section>
  )
}

function SelectedChrome({
  c,
  resolution,
  onHandle,
}: {
  c: Component
  resolution: Resolution
  onHandle: (e: ReactPointerEvent, h: Handle) => void
}) {
  const px = `${Math.round((c.box.width / 100) * resolution.width)}×${Math.round((c.box.height / 100) * resolution.height)}`
  return (
    <>
      {c.type === 'boot_menu' && (
        <span className="absolute inset-1.5 flex flex-col gap-1 overflow-hidden">
          <span className="h-3.5 flex-none bg-accent/28" />
          {[0, 1, 2].map(i => (
            <span key={i} className="h-3.5 flex-none border border-dashed border-accent/35" />
          ))}
        </span>
      )}
      <span className="absolute bottom-full -left-0.5 mb-1 bg-accent px-1.5 py-px font-mono text-3xs text-accent-ink">
        {c.type} · {px}
      </span>
      {HANDLES.map(({ h, cls }) => (
        <span
          key={h}
          aria-hidden
          className={`absolute size-2.5 border-[1.5px] border-accent bg-white ${cls}`}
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
    <FloatingPanel
      id="inspector"
      className="right-3.5 bottom-3.5 flex max-h-[calc(100%-1.75rem)] w-80"
      renderCollapsed={({ expand, offset }) => (
        // Minimised to its title bar, docked on the pane's bottom edge below where the panel was.
        <button
          type="button"
          title="Show inspector"
          aria-expanded={false}
          onClick={expand}
          style={{ transform: `translateX(${offset.x}px)` }}
          className="absolute right-3.5 bottom-0 z-10 flex w-80 items-center gap-2 rounded-t-[10px] border border-b-0 border-line bg-panel px-3.5 py-2.5 text-left shadow-[0_-6px_20px_rgba(0,0,0,.4)] hover:bg-chip"
        >
          <span className="font-semibold">{title}</span>
          <span className="ml-auto font-mono text-2xs text-ink-muted">{subtitle}</span>
        </button>
      )}
    >
      {({ grip, collapse }) => (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto rounded-[10px] border border-line bg-panel p-3.5 shadow-[0_14px_36px_rgba(0,0,0,.5)]">
          <div {...grip} className={`${grip.className} flex items-center gap-2`}>
            <span className="font-semibold">{title}</span>
            <span className="ml-auto font-mono text-2xs text-ink-muted">{subtitle}</span>
            <button
              type="button"
              title="Minimise inspector"
              aria-label="Minimise inspector"
              aria-expanded
              onPointerDown={stop}
              onClick={collapse}
              className="flex size-6 items-center justify-center rounded border border-line pb-1.5 leading-none font-semibold text-ink-muted hover:border-line-strong hover:bg-chip hover:text-ink"
            >
              _
            </button>
          </div>
          {box && onBoxChange && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
              {(Object.keys(box) as (keyof Box)[]).map(k => (
                <label key={k} className="flex items-center gap-1 rounded border border-line bg-field px-2 py-1.5">
                  <span className="text-ink-muted">{k}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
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
            <summary className="cursor-pointer text-xs text-ink-muted">All properties</summary>
            <div className="mt-2 flex flex-col gap-2">{fields.filter(f => !f.basic).map(row)}</div>
          </details>
          <button
            type="button"
            onClick={action.onClick}
            className="rounded-[5px] border border-[#3a2d2d] py-1.5 text-xs text-[#d9a3a3] hover:bg-[#3a2d2d]"
          >
            {action.label}
          </button>
        </div>
      )}
    </FloatingPanel>
  )
}

const control = 'h-6 w-40 rounded border border-line bg-field px-1.5 font-mono text-xs outline-none focus:border-accent'
// GRUB's theme parser can't escape these, so they're dropped as you type.
const clean = (s: string) => s.replace(/["\r\n]/g, '')

function FieldRow({ field, value, onChange }: { field: Field; value: Value | undefined; onChange: (v: Value | undefined) => void }) {
  const { key, kind, options } = field
  let input
  if (kind === 'color') {
    const hex = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'
    input = (
      <span className="flex w-40 items-center gap-1">
        <input
          type="color"
          aria-label={key}
          value={hex}
          onChange={e => onChange(e.target.value)}
          className="h-6 w-8 cursor-pointer bg-transparent"
        />
        <span className="flex-1 font-mono text-xs">{value === undefined ? '—' : String(value)}</span>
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
        {opts.map(o => (
          <option key={o}>{o}</option>
        ))}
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
      <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-muted" title={key}>
        {key}
      </span>
      {input}
    </div>
  )
}
