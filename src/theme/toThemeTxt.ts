import type { Box, Component, Theme, Value } from './model'

// GRUB's theme parser has no escape sequences: a quoted value ends at the next `"`.
function str(s: string): string {
  if (/["\n\r]/.test(s)) throw new Error(`theme.txt: value can't contain quotes or newlines: ${JSON.stringify(s)}`)
  return `"${s}"`
}

const value = (v: Value) => (typeof v === 'string' ? str(v) : String(v))
// GRUB parses percentages as integers: "12.5%" is a fatal "unrecognized number".
// Boxes from before the 1% grid (or typed in) may still be fractional, so round here too.
const pct = (n: number) => `${Math.round(n)}%`

function component(c: Component, indent: string): string[] {
  const inner = indent + '  '
  const box = (Object.keys(c.box) as (keyof Box)[]).map(k => `${inner}${k} = ${pct(c.box[k])}`)
  const props = Object.entries(c.props).map(([k, v]) => `${inner}${k} = ${value(v)}`)
  const children = 'children' in c ? c.children.flatMap(ch => component(ch, inner)) : []
  return [`${indent}+ ${c.type} {`, ...box, ...props, ...children, `${indent}}`]
}

/** Serialises the editor model to GRUB's theme.txt format. */
export function toThemeTxt(theme: Theme): string {
  const global = Object.entries(theme.global).map(([k, v]) => `${k}: ${value(v)}`)
  const blocks = theme.components.map(c => component(c, '').join('\n'))
  return [global.join('\n'), ...blocks].filter(Boolean).join('\n\n') + '\n'
}
