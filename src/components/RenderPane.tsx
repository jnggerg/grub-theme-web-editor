import { useEffect, useRef, useState } from 'react'
import { V86 } from 'v86'
import { buildDisk, FONT_FILES } from '../render/disk'
import { RESOLUTIONS, type Resolution, type Theme } from '../theme/model'

type Props = { theme: Theme; resolution: Resolution; onResolution: (r: Resolution) => void }

const fontsPromise = Promise.all(
  FONT_FILES.map(async name => {
    const res = await fetch(`/fonts/${name}`)
    if (!res.ok) throw new Error(`font ${name}: HTTP ${res.status}`)
    return [name, new Uint8Array(await res.arrayBuffer())] as const
  }),
).then(Object.fromEntries)

// Boots GRUB in v86 with the theme on hd0; reboots (debounced) whenever the theme or resolution changes.
function useGrub(theme: Theme, res: Resolution, screen: React.RefObject<HTMLDivElement | null>, replay: number) {
  const [error, setError] = useState<string>()
  const [mode, setMode] = useState<string>()
  const emulator = useRef<V86>(undefined)
  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const disk = buildDisk(theme, res, await fontsPromise)
        await emulator.current?.destroy()
        if (cancelled || !screen.current) return
        setError(undefined)
        setMode(undefined)
        const vm = new V86({
          wasm_path: '/v86.wasm',
          bios: { url: '/seabios.bin' },
          vga_bios: { url: '/vgabios.bin' },
          cdrom: { url: '/grub.iso' },
          hda: { buffer: disk.buffer as ArrayBuffer },
          boot_order: 0x213, // CD first; hda has no boot sector
          screen_container: screen.current,
          memory_size: 64 * 1024 * 1024,
          vga_memory_size: Math.max(8, Math.ceil((res.width * res.height * 4) / 2 ** 20)) * 2 ** 20,
          autostart: true,
        })
        vm.add_listener('screen-set-size', ([w, h, bpp]: number[]) => bpp && setMode(`${w}×${h}`))
        vm.keyboard_set_enabled(false) // only while the screen has focus, so editor shortcuts keep working
        emulator.current = vm
      } catch (err) {
        if (!cancelled) setError((err as Error).message)
      }
    }, 600)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [theme, res, screen, replay])
  useEffect(() => () => void emulator.current?.destroy(), [])
  return { error, mode, setKeyboard: (on: boolean) => emulator.current?.keyboard_set_enabled(on) }
}

const Key = ({ k }: { k: string }) => <kbd className="rounded border border-line px-2 py-1 text-ink-soft">{k}</kbd>

export function RenderPane({ theme, resolution, onResolution }: Props) {
  const screen = useRef<HTMLDivElement>(null)
  const [replay, setReplay] = useState(0)
  const { error, mode, setKeyboard } = useGrub(theme, resolution, screen, replay)
  return (
    <section className="relative flex flex-col overflow-hidden rounded-lg border border-line bg-black" aria-label="Render">
      <div className="flex items-center gap-1.5 px-3.5 py-3">
        <span className="size-1.5 rounded-full bg-accent" />
        <span className="font-mono text-2xs font-medium tracking-[.06em]">RENDER</span>
        {mode && (
          <span className={`ml-2 font-mono text-2xs ${mode === `${resolution.width}×${resolution.height}` ? 'text-ink-muted' : 'text-red-400'}`}>
            GRUB {mode}
          </span>
        )}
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
        <div
          ref={screen}
          tabIndex={0}
          aria-label="GRUB preview, focus to send keys"
          onFocus={() => setKeyboard(true)}
          onBlur={() => setKeyboard(false)}
          className="relative overflow-hidden bg-screen outline-accent focus:outline [&>canvas]:size-full [&>canvas]:[image-rendering:auto]!"
          style={{
            aspectRatio: `${resolution.width} / ${resolution.height}`,
            width: `min(100cqw, 100cqh * ${resolution.width / resolution.height})`,
          }}
        >
          <div className="whitespace-pre font-mono text-[14px] leading-[14px] text-ink-muted" />
          <canvas className="hidden" />
          {error && <p className="absolute inset-0 p-3 font-mono text-xs text-red-400">{error}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 px-3.5 py-3 font-mono text-xs text-ink-muted">
        <Key k="↑" />
        <Key k="↓" />
        <Key k="⏎" />
        <Key k="c" />
        <span className="ml-1">click render to drive it</span>
        <div className="flex-1" />
        <button type="button" className="hover:text-ink" onClick={() => setReplay(n => n + 1)}>⟲ replay timeout</button>
      </div>
    </section>
  )
}
