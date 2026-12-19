# GRUB Theme Creator (POC)

> Historical notes from the proof of concept that lived in `poc/` (removed once the renderer moved into the app). `scripts/build-iso.sh` and `grub-iso/` now sit at the repo root (`npm run build:iso`); the other `poc/` paths below no longer exist.

A web page that boots a real GRUB (BIOS / i386-pc build) inside the [v86](https://github.com/copy/v86) browser emulator and shows its themed boot menu. The theme (`grub.cfg`, `theme.txt`, background image, fonts) is built in browser memory. Editing it never touches the server.

Stack: Vite + plain TypeScript, `v86` npm package (0.5.472). No framework.

## Running

```sh
npm install
npm run build:iso   # only needed if grub-iso/ changes (rarely)
npm run dev         # http://localhost:5173
npm test            # tar writer self-check against system tar
```

ISO build dependencies (`scripts/build-iso.sh` checks for them and tells you what's missing):

| Need            | Debian/Ubuntu | Fedora                                 |
| --------------- | ------------- | -------------------------------------- |
| `grub-mkrescue` | `grub-common` | `grub2-tools-extra` (`grub2-mkrescue`) |
| i386-pc modules | `grub-pc-bin` | `grub2-pc-modules`                     |
| ISO writer      | `xorriso`     | `xorriso`                              |
| FAT tools       | `mtools`      | `mtools`                               |

## How it works

```
 server (static files)                 browser
 ─────────────────────                 ───────────────────────────────────────────
 grub.iso  (fixed stub)  ──cdrom──▶    v86 emulator
 v86.wasm, seabios.bin,                  │
 vgabios.bin, fonts/*.pf2                ├─ boots GRUB from the CD
                                         │
                         ──hda────▶      └─ hd0 = tar archive built in JS:
                                              grub.cfg, theme.txt,
                                              background.png, *.pf2
```

1. **The ISO is a stub.** `grub-iso/boot/grub/grub.cfg` only does:

   ```
   insmod biosdisk
   insmod tar
   set root=(hd0)
   configfile /grub.cfg
   ```

   `grub-mkrescue` puts every i386-pc module on the CD, and `$prefix` stays on the CD, so `insmod` anything works from the user config.

2. **hd0 is a tar archive made in JS.** GRUB's `tar` module mounts a plain ustar archive as a read-only filesystem. That's the smallest thing GRUB can read as files without a filesystem library. `src/tar.ts` writes a flat archive: a 512-byte header plus the data for each file, then two zero blocks at the end.

3. **The page** (`src/main.ts`) on every boot / Re-run:
   - takes the current text of the `grub.cfg` and `theme.txt` textareas (pre-filled from `src/default-grub.cfg` / `src/default-theme.txt`),
   - takes the background as an 8-bit PNG (the default gradient is drawn on a canvas; an uploaded image is drawn onto a 1024x768 canvas and exported as PNG),
   - adds the prebuilt fonts fetched once from `public/fonts/`,
   - packs them with `tar()`, destroys the old emulator and starts a new `V86` with `cdrom: grub.iso`, `hda: <tar buffer>`, `boot_order: 0x213` (CD first).

4. **Screen**: `#screen_container` holds a `<div>` (text mode) and a `<canvas>` (graphics mode). v86's screen adapter uses the first of each.

### Gotchas found along the way

- **16-bit PNGs render as coloured stripes in GRUB.** ImageMagick's `gradient:` defaults to 16-bit. Canvas `toBlob("image/png")` gives 8-bit RGBA, which works.
- **GRUB picks the image decoder from the file extension.** Reading the image as a raw blocklist (`(hd0)0+8192`) fails with "unsupported format". That's why hd0 holds a real filesystem (tar) instead of raw bytes.
- **The npm package has no BIOS files and no `src/`.** `seabios.bin` / `vgabios.bin` were downloaded from v86 GitHub `master` (not the exact commit of the npm build, cc37f35). Options were checked against `src/browser/starter.js` on master and the package's `v86.d.ts`. The constructor is `V86`.
- **Paths in the user config resolve against `(hd0)/`** because of `set root=(hd0)`. Relative paths in `theme.txt` resolve against the theme file's directory, which is also `(hd0)/`.

## Files

| Path                                            | What                                                            |
| ----------------------------------------------- | --------------------------------------------------------------- |
| `index.html`                                    | file input, Re-run button, screen container, the two textareas  |
| `src/main.ts`                                   | builds the disk, (re)starts the emulator, measures boot time    |
| `src/tar.ts`                                    | flat ustar writer                                               |
| `src/tar.test.ts`                               | `npm test`, round-trips through system `tar`                    |
| `src/default-grub.cfg`, `src/default-theme.txt` | starting config (bundled via Vite `?raw`)                       |
| `grub-iso/boot/grub/grub.cfg`                   | the fixed ISO stub                                              |
| `scripts/build-iso.sh`                          | dependency check + `grub-mkrescue` → `public/grub.iso`          |
| `public/`                                       | static files: `grub.iso`, `v86.wasm`, BIOS files, `fonts/*.pf2` |

## Current state

Working and verified in headless Firefox (system Firefox driven by puppeteer-core):

- Themed menu renders: background, title font, `boot_menu`, timeout label.
- Uploading an image sets it as the background.
- Editing `theme.txt` / `grub.cfg` in the page and pressing Re-run applies the changes.
- Re-run cleanly tears down and recreates the emulator.

Boot time (until the highlighted menu entry is drawn): about **2–2.5s on first load**, about **1.5–1.9s on Re-run**. GRUB enters 1024x768 at about 0.6–1.2s.

## Limitations / not done

- **Fonts**: only the two prebuilt `.pf2` files in `public/fonts/` (Noto Sans Regular 20, Bold 28), listed in `FONTS` in `src/main.ts`. Converting TTF → PF2 in the browser isn't solved (`grub-mkfont` is native; options: compile it to WASM, or write a converter with a font-parsing library). New fonts: `grub2-mkfont -s <size> -o public/fonts/x.pf2 font.ttf` and add the file name to `FONTS`.
- **Flat disk only**: no directories in the tar, names must be under 100 bytes. Reference files as `/name`.
- **Background is stretched** to 1024x768, not cropped. `gfxmode` is fixed at 1024x768 in the default config.
- **Only one image**: no extra theme images yet (e.g. `selected_item_pixmap`, icons). Adding them means adding more entries to the `tar()` call.
- **No persistence**: edits live in page memory and are lost on reload.
- **GRUB errors** (bad theme syntax etc.) only show on the emulated screen. The page doesn't surface them.
- **Only tested in Firefox.** Not tested in Chrome/Safari.
- **ISO is ~11.6 MB** because it includes every module. It could be trimmed with `grub-mkrescue --install-modules=...`.
- No production build or deploy setup checked beyond `vite build` existing as a script.
