type Props = { name: string; onThemeTxt: () => void }

const button = 'rounded-md border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-line-strong hover:bg-chip hover:text-ink'

// shortcut: Assets/Import/Export are inert; wire them when the asset modal and zip export exist.
export function TopBar({ name, onThemeTxt }: Props) {
  return (
    <header className="flex h-14 flex-none items-center gap-3 border-b border-line bg-bar px-4">
      <div className="size-4.5 rounded bg-accent" aria-hidden />
      <span className="font-mono text-base font-medium">Grub Theme Editor</span>
      <span className="text-[#55595e]">/</span>
      <span className="font-mono text-xs">{name}</span>
      <div className="flex-1" />
      <button type="button" className={button}>Assets · 0</button>
      <button type="button" className={button}>Import</button>
      <button type="button" className={button} onClick={onThemeTxt}>theme.txt</button>
      <button type="button" className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink hover:brightness-110">
        Export .zip
      </button>
    </header>
  )
}
