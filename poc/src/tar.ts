// Flat ustar archive (no directories, names < 100 bytes). GRUB's tar module mounts it as a filesystem.
export function tar(files: Record<string, Uint8Array>): Uint8Array {
  const entries = Object.entries(files);
  const blocks = entries.reduce((n, [, data]) => n + 1 + Math.ceil(data.length / 512), 2); // +2 zero end blocks
  const out = new Uint8Array(512 * blocks);
  let off = 0;
  for (const [name, data] of entries) {
    if (new TextEncoder().encode(name).length >= 100) throw new Error(`tar: name too long: ${name}`);
    const put = (at: number, s: string) => out.set(new TextEncoder().encode(s), off + at);
    const oct = (n: number, width: number) => n.toString(8).padStart(width - 1, "0") + "\0";
    put(0, name);
    put(100, oct(0o644, 8));
    put(108, oct(0, 8));
    put(116, oct(0, 8));
    put(124, oct(data.length, 12));
    put(136, oct(0, 12));
    put(148, "        "); // checksum is computed with this field as spaces
    put(156, "0");
    put(257, "ustar\0" + "00");
    let sum = 0;
    for (let i = off; i < off + 512; i++) sum += out[i];
    put(148, sum.toString(8).padStart(6, "0") + "\0 ");
    out.set(data, off + 512);
    off += 512 * (1 + Math.ceil(data.length / 512));
  }
  return out;
}
