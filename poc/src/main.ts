import { V86 } from "v86";
import { tar } from "./tar";
import defaultCfg from "./default-grub.cfg?raw";
import defaultTheme from "./default-theme.txt?raw";

// shortcut: fixed list of prebuilt fonts served from public/fonts; upgrade when users can pick/upload fonts.
const FONTS = ["noto_sans_20.pf2", "noto_sans_28.pf2"];

const status = document.getElementById("status")!;
const cfg = document.getElementById("cfg") as HTMLTextAreaElement;
const theme = document.getElementById("theme") as HTMLTextAreaElement;
cfg.value = defaultCfg;
theme.value = defaultTheme;
let emulator: V86 | undefined;
let background: Uint8Array;

const fonts = Object.fromEntries(await Promise.all(FONTS.map(async name => {
  const res = await fetch(`/fonts/${name}`);
  if (!res.ok) throw new Error(`font ${name}: HTTP ${res.status}`);
  return [name, new Uint8Array(await res.arrayBuffer())];
})));

async function toPng(source: CanvasImageSource): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  canvas.getContext("2d")!.drawImage(source, 0, 0, 1024, 768);
  // Canvas PNG export is 8-bit RGBA; GRUB mis-renders 16-bit PNGs.
  const png = await new Promise<Blob>((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error("PNG encode failed"))), "image/png"));
  return new Uint8Array(await png.arrayBuffer());
}

function defaultBackground(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 768;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 768);
  g.addColorStop(0, "#1e3c72");
  g.addColorStop(1, "#7b2ff7");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 768);
  return c;
}

async function boot() {
  await emulator?.destroy();
  const t0 = performance.now();
  status.textContent = "booting…";
  // hd0 is a tar archive; the ISO's stub grub.cfg does `set root=(hd0); configfile /grub.cfg`.
  const enc = new TextEncoder();
  const disk = tar({
    "grub.cfg": enc.encode(cfg.value),
    "theme.txt": enc.encode(theme.value),
    "background.png": background,
    ...fonts,
  });
  emulator = new V86({
    wasm_path: "/v86.wasm",
    bios: { url: "/seabios.bin" },
    vga_bios: { url: "/vgabios.bin" },
    cdrom: { url: "/grub.iso" },
    hda: { buffer: disk.buffer as ArrayBuffer },
    boot_order: 0x213, // CD first; hda has no boot sector
    screen_container: document.getElementById("screen_container") as HTMLElement,
    memory_size: 64 * 1024 * 1024,
    vga_memory_size: 8 * 1024 * 1024,
    autostart: true,
  });
  // GRUB switching to 1024x768 gfxterm is the "menu is up" signal.
  emulator.add_listener("screen-set-size", ([w, h, bpp]: number[]) => {
    if (w === 1024 && h === 768 && bpp) status.textContent = `gfx mode after ${((performance.now() - t0) / 1000).toFixed(2)}s`;
  });
  (window as any).emulator = emulator;
}

document.getElementById("bg")!.addEventListener("change", async e => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    background = await toPng(await createImageBitmap(file));
  } catch (err) {
    status.textContent = `Could not use that image: ${err}`;
    return;
  }
  boot();
});
document.getElementById("rerun")!.addEventListener("click", boot);

background = await toPng(defaultBackground());
boot();
