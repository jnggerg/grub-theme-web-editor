import { RESOLUTIONS, type Resolution } from '../theme/model'

type Props = { resolution: Resolution; onResolution: (r: Resolution) => void }

const Key = ({ k }: { k: string }) => <kbd className="rounded border border-line px-2 py-1 text-ink-soft">{k}</kbd>

export function RenderPane({ resolution, onResolution }: Props) {
  return (
    <section className="relative flex flex-col overflow-hidden rounded-lg border border-line bg-black" aria-label="Render">
      <div className="flex items-center gap-1.5 px-3.5 py-3">
        <span className="size-1.5 rounded-full bg-accent" />
        <span className="font-mono text-2xs font-medium tracking-[.06em]">RENDER</span>
        <div className="flex-1" />
        <div className="flex gap-0.5 rounded-[5px] border border-line bg-field p-0.5 font-mono text-xs" role="group">
          {RESOLUTIONS.map(r => (
            <button
              key={r.label}
              type="button"
              aria-pressed={r === resolution}
              onClick={() => onResolution(r)}
              className={`rounded-[3px] px-2.5 py-1 ${r === resolution ? 'bg-chip' : 'text-ink-muted hover:text-ink'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-4.5 [container-type:size]">
        {/* shortcut: placeholder until the v86 preview from poc/ is moved in. */}
        <div
          className="flex items-center justify-center bg-screen font-mono text-xs text-ink-muted"
          style={{
            aspectRatio: `${resolution.width} / ${resolution.height}`,
            width: `min(100cqw, 100cqh * ${resolution.width / resolution.height})`,
          }}
        >
          GRUB preview not wired yet
        </div>
      </div>
      <div className="flex items-center gap-2 px-3.5 py-3 font-mono text-xs text-ink-muted">
        <Key k="↑" />
        <Key k="↓" />
        <Key k="⏎" />
        <Key k="c" />
        <span className="ml-1">click render to drive it</span>
        <div className="flex-1" />
        <button type="button" className="hover:text-ink">⟲ replay timeout</button>
      </div>
    </section>
  )
}
