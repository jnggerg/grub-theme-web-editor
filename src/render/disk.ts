import type { Resolution, Theme } from '../theme/model'
import { FONTS } from '../theme/fields'
import { toThemeTxt } from '../theme/toThemeTxt'
import { tar } from './tar'

/** public/fonts file for each of FONTS: "Noto Sans Bold 28" → noto_sans_bold_28.pf2. */
export const FONT_FILES = FONTS.map(f => `${f.toLowerCase().replaceAll(' ', '_')}.pf2`)

export function grubCfg(res: Resolution): string {
  return `insmod all_video
insmod gfxterm
insmod png
set gfxmode=${res.width}x${res.height},auto
terminal_output gfxterm
${FONT_FILES.map(f => `loadfont /${f}`).join('\n')}
set theme=/theme.txt
set timeout=10

menuentry "Fedora Linux" { echo "Booting Fedora Linux"; sleep 3 }
menuentry "Windows Boot Manager" { echo "Booting Windows"; sleep 3 }
menuentry "UEFI Firmware Settings" { echo "Entering firmware setup"; sleep 3 }
`
}

/** hd0 for the preview VM: the ISO's stub grub.cfg does `set root=(hd0); configfile /grub.cfg`. */
export function buildDisk(theme: Theme, res: Resolution, fonts: Record<string, Uint8Array>): Uint8Array {
  const enc = new TextEncoder()
  return tar({ 'grub.cfg': enc.encode(grubCfg(res)), 'theme.txt': enc.encode(toThemeTxt(theme)), ...fonts })
}
