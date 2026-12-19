import { FONTS } from './fields'

// Editor data model. Property keys are GRUB's own names, so the translator can write them as-is.

export type Value = string | number | boolean

/** Position and size in percent (0–100) of the screen, or of the parent container. */
export type Box = { left: number; top: number; width: number; height: number }

export type LeafType = 'boot_menu' | 'label' | 'image' | 'progress_bar' | 'circular_progress'
export type ContainerType = 'vbox' | 'hbox' | 'canvas'

export type Leaf = { type: LeafType; box: Box; props: Record<string, Value> }
export type Container = { type: ContainerType; box: Box; props: Record<string, Value>; children: Component[] }
export type Component = Leaf | Container

/** Screen size the theme is laid out and previewed at (becomes gfxmode later). */
export type Resolution = { label: string; width: number; height: number }

export const RESOLUTIONS: Resolution[] = [
  { label: '720p', width: 1280, height: 720 },
  { label: '1080p', width: 1920, height: 1080 },
  { label: '1440p', width: 2560, height: 1440 },
]
// Only modes v86 can show: its card caps at 2560×1600 and GRUB can only pick modes in SeaVGABIOS's table.

export type Theme = {
  name: string
  /** Top-level `key: value` lines, e.g. `desktop-color`, `title-text`. */
  global: Record<string, Value>
  components: Component[]
}

const FONT = FONTS[0]
const BOLD = FONTS[3]

export const defaultTheme: Theme = {
  name: 'default',
  global: {
    'title-text': '',
    'desktop-color': '#0d1012',
    'message-font': FONT,
    'message-color': '#e9ecef',
  },
  components: [
    {
      type: 'label',
      box: { left: 28, top: 18, width: 44, height: 7 },
      props: { text: 'Select an operating system', font: BOLD, color: '#e9ecef', align: 'center' },
    },
    {
      type: 'boot_menu',
      box: { left: 30, top: 30, width: 40, height: 36 },
      props: {
        item_font: FONT,
        item_color: '#9aa0a6',
        selected_item_font: FONT,
        selected_item_color: '#ffffff',
        item_height: 44,
        item_spacing: 6,
      },
    },
    {
      type: 'progress_bar',
      box: { left: 36, top: 76, width: 28, height: 2 },
      props: { id: '__timeout__', fg_color: '#5fd08f', bg_color: '#24282c', border_color: '#24282c' },
    },
    {
      type: 'label',
      box: { left: 30, top: 81, width: 40, height: 5 },
      props: { id: '__timeout__', text: 'Booting in %d seconds', font: FONT, color: '#7d848b', align: 'center' },
    },
  ],
}

export type NewType = Exclude<LeafType, 'image'>

const NEW: Record<NewType, { width: number; height: number; props: Record<string, Value> }> = {
  boot_menu: {
    width: 40,
    height: 36,
    props: {
      item_font: FONT,
      item_color: '#cccccc',
      selected_item_font: FONT,
      selected_item_color: '#ffffff',
      item_height: 36,
      item_spacing: 4,
    },
  },
  label: { width: 30, height: 6, props: { text: 'Label', font: FONT, color: '#ffffff', align: 'center' } },
  progress_bar: { width: 30, height: 2, props: { id: '__timeout__', fg_color: '#5fd08f', bg_color: '#24282c', border_color: '#24282c' } },
  circular_progress: { width: 8, height: 14, props: { id: '__timeout__', num_ticks: 64 } },
}

/** A new component of `type`, centred on screen. */
export function newComponent(type: NewType): Leaf {
  const { width, height, props } = NEW[type]
  return { type, box: { left: (100 - width) / 2, top: (100 - height) / 2, width, height }, props: { ...props } }
}
