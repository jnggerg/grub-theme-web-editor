import { Segmented } from './Segmented'

export type WindowMode = 'split' | 'full'
type Props = { name: string; onThemeTxt: () => void; mode: WindowMode; onMode: (m: WindowMode) => void }

const icon = (inner: React.ReactNode) => (
  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
    {inner}
  </svg>
)
const WINDOW_MODES = [
  { value: 'split' as const, title: 'Split view', label: icon(<path d="M8 3v10" />) },
  { value: 'full' as const, title: 'Full view', label: icon(<path d="M5 6V5h1M11 6V5h-1M5 10v1h1M11 10v1h-1" />) },
]

const button = 'rounded-md border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-line-strong hover:bg-chip hover:text-ink'

// shortcut: Assets/Import/Export are inert; wire them when the asset modal and zip export exist.
export function TopBar({ name, onThemeTxt, mode, onMode }: Props) {
  return (
    <header className="flex h-14 flex-none items-center gap-3 border-b border-line bg-bar px-4">
      <div className="size-4.5 rounded bg-accent" aria-hidden />
      <span className="font-mono text-base font-medium">Grub Theme Editor</span>
      <span className="text-[#55595e]">/</span>
      <span className="font-mono text-xs">{name}</span>
      <div className="flex-1" />
      <Segmented label="Window layout" options={WINDOW_MODES} value={mode} onChange={onMode} />
      <span className="mx-1 h-5 w-px bg-line" aria-hidden />
      <button type="button" className={button}>
        Assets · 0
      </button>
      <button type="button" className={button}>
        Import
      </button>
      <button type="button" className={button} onClick={onThemeTxt}>
        theme.txt
      </button>
      <button type="button" className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink hover:brightness-110">
        Export .zip
      </button>
    </header>
  )
}
