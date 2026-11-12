type Props = { name: string; onThemeTxt: () => void }

// shortcut: Assets/Import/Export are inert; wire them when the asset modal and zip export exist.
export function TopBar({ name, onThemeTxt }: Props) {
  return (
    <header className="flex h-12 flex-none items-center gap-3.5 border-b border-line bg-bar px-4">
      <div className="size-[18px] rounded bg-accent" aria-hidden />
      <span className="font-mono text-[13px] font-medium">grubforge</span>
      <span className="text-[#55595e]">/</span>
      <span className="font-mono">{name}</span>
      <span className="rounded-[3px] border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">in memory</span>
      <div className="flex-1" />
      <button type="button" className="text-ink-soft hover:text-ink">Assets · 0</button>
      <button type="button" className="text-ink-soft hover:text-ink">Import</button>
      <button type="button" className="text-ink-soft hover:text-ink" onClick={onThemeTxt}>theme.txt</button>
      <button type="button" className="rounded-[5px] bg-accent px-3.5 py-[7px] font-semibold text-accent-ink">
        Export .zip
      </button>
    </header>
  )
}
