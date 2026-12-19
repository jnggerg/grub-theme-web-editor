import type { ReactNode } from 'react'

type Option<T> = { value: T; label: ReactNode; title?: string }
type Props<T> = { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string }

/** Pill group of toggle buttons; exactly one is pressed. */
export function Segmented<T>({ options, value, onChange, label }: Props<T>) {
  return (
    <div className="flex gap-0.5 rounded-[5px] border border-line bg-field p-0.5 font-mono text-xs" role="group" aria-label={label}>
      {options.map(o => (
        <button
          key={String(o.value)}
          type="button"
          title={o.title}
          aria-label={o.title}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`flex items-center rounded-[3px] px-2.5 py-1 ${o.value === value ? 'bg-chip text-ink' : 'text-ink-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
