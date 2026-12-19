#!/usr/bin/env bash
# Builds the prebuilt GRUB fonts in public/fonts. Keep the list in sync with FONTS in src/theme/fields.ts.
# Sizes step ×1.5 per preview resolution (720p → 1080p → 1440p) from 20 (regular) and 28 (bold).
set -euo pipefail
cd "$(dirname "$0")/.."

MKFONT=$(command -v grub-mkfont || command -v grub2-mkfont || true)
[ -n "$MKFONT" ] || { echo "Missing grub-mkfont (Debian: grub-common, Fedora: grub2-tools-minimal)" >&2; exit 1; }
DIR=/usr/share/fonts/google-noto # Fedora: google-noto-sans-fonts
for f in Regular Bold; do [ -f "$DIR/NotoSans-$f.ttf" ] || { echo "Missing $DIR/NotoSans-$f.ttf" >&2; exit 1; }; done

build() { "$MKFONT" -s "$2" -o "public/fonts/noto_sans_${1,,}_$2.pf2" "$DIR/NotoSans-$1.ttf" 2>/dev/null; }
for s in 20 30 45; do build Regular $s; done
for s in 28 42 63; do build Bold $s; done
ls -la public/fonts
