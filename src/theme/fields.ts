import type { LeafType } from './model'

// The prebuilt .pf2 fonts in public/fonts (scripts/build-fonts.sh). GRUB fonts are fixed-size bitmaps,
// so each size is its own file; sizes step ×1.5 per preview resolution.
// shortcut: fixed font list; upgrade when fonts can be uploaded via the asset manager.
export const FONTS = [
  'Noto Sans Regular 20',
  'Noto Sans Regular 30',
  'Noto Sans Regular 45',
  'Noto Sans Bold 28',
  'Noto Sans Bold 42',
  'Noto Sans Bold 63',
]

export type Field = {
  key: string
  kind: 'text' | 'number' | 'color' | 'bool' | 'select'
  options?: string[]
  /** Shown in the inspector directly; the rest sit under "All properties". */
  basic?: boolean
}

const font = (key: string, basic = true): Field => ({ key, kind: 'select', options: FONTS, basic })
const color = (key: string, basic = true): Field => ({ key, kind: 'color', basic })
const num = (key: string, basic = false): Field => ({ key, kind: 'number', basic })
const COMMON: Field[] = [
  { key: 'id', kind: 'text' },
  { key: 'visible', kind: 'bool' },
]

// Property names checked against the strings in GRUB's gfxmenu.mod.
// shortcut: properties that take images (pixmaps, bitmaps, desktop-image, terminal-box) are left out; add with the asset manager.
export const GLOBAL_FIELDS: Field[] = [
  { key: 'title-text', kind: 'text', basic: true },
  font('title-font'),
  color('title-color'),
  color('desktop-color'),
  font('message-font', false),
  color('message-color', false),
  color('message-bg-color', false),
  font('terminal-font', false),
  { key: 'terminal-left', kind: 'text' },
  { key: 'terminal-top', kind: 'text' },
  { key: 'terminal-width', kind: 'text' },
  { key: 'terminal-height', kind: 'text' },
  num('terminal-border'),
]

export const FIELDS: Record<LeafType, Field[]> = {
  boot_menu: [
    font('item_font'),
    color('item_color'),
    font('selected_item_font'),
    color('selected_item_color'),
    num('item_height', true),
    num('item_spacing', true),
    num('item_padding'),
    num('item_icon_space'),
    num('icon_width'),
    num('icon_height'),
    { key: 'scrollbar', kind: 'bool' },
    num('scrollbar_width'),
    { key: 'scrollbar_slice', kind: 'select', options: ['west', 'center', 'east'] },
    num('scrollbar_left_pad'),
    num('scrollbar_right_pad'),
    num('scrollbar_top_pad'),
    num('scrollbar_bottom_pad'),
    { key: 'scrollbar_thumb_overlay', kind: 'bool' },
    ...COMMON,
  ],
  label: [
    { key: 'text', kind: 'text', basic: true },
    font('font'),
    color('color'),
    { key: 'align', kind: 'select', options: ['left', 'center', 'right'], basic: true },
    ...COMMON,
  ],
  progress_bar: [
    color('fg_color'),
    color('bg_color'),
    color('border_color'),
    { key: 'text', kind: 'text' },
    font('font', false),
    color('text_color', false),
    ...COMMON,
  ],
  circular_progress: [num('num_ticks', true), num('start_angle', true), { key: 'ticks_disappear', kind: 'bool' }, ...COMMON],
  image: COMMON,
}
