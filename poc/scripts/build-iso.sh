#!/usr/bin/env bash
# Builds public/grub.iso (BIOS / i386-pc) from grub-iso/.
set -euo pipefail
cd "$(dirname "$0")/.."

# Debian/Ubuntu ship grub-mkrescue, Fedora/RHEL ship grub2-mkrescue.
MKRESCUE=$(command -v grub-mkrescue || command -v grub2-mkrescue || true)
MODDIR=$(ls -d /usr/lib/grub/i386-pc 2>/dev/null || true)

missing=()
[ -n "$MKRESCUE" ] || missing+=("grub-mkrescue (Debian: grub-common, Fedora: grub2-tools-extra)")
[ -f "$MODDIR/gfxterm.mod" ] || missing+=("i386-pc modules (Debian: grub-pc-bin, Fedora: grub2-pc-modules)")
command -v xorriso >/dev/null || missing+=("xorriso")
command -v mformat >/dev/null || missing+=("mtools")
if [ ${#missing[@]} -gt 0 ]; then
  echo "Missing:" >&2; printf '  - %s\n' "${missing[@]}" >&2; exit 1
fi

"$MKRESCUE" -d "$MODDIR" -o public/grub.iso grub-iso/
ls -la public/grub.iso
