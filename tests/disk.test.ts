import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildDisk, FONT_FILES } from '../src/render/disk'
import { tar } from '../src/render/tar'
import { FONTS } from '../src/theme/fields'
import { defaultTheme, RESOLUTIONS } from '../src/theme/model'
import { toThemeTxt } from '../src/theme/toThemeTxt'

// Unpacks with the system tar, the same format GRUB's tar module reads.
function untar(archive: Uint8Array): Record<string, string> {
  const dir = mkdtempSync(join(tmpdir(), 'disk-test-'))
  writeFileSync(join(dir, 'd.tar'), archive)
  const names = execFileSync('tar', ['tf', 'd.tar'], { cwd: dir }).toString().trim().split('\n')
  execFileSync('tar', ['xf', 'd.tar'], { cwd: dir })
  return Object.fromEntries(names.map(n => [n, readFileSync(join(dir, n), 'latin1')]))
}

describe('tar', () => {
  it('round-trips through the system tar, including empty and block-sized files', () => {
    const files = {
      'a.bin': new Uint8Array(1000).map((_, i) => i * 7),
      empty: new Uint8Array(0),
      'exact.bin': new Uint8Array(512).fill(9),
    }
    const out = untar(tar(files))
    for (const [name, data] of Object.entries(files)) expect(out[name]).toBe(Buffer.from(data).toString('latin1'))
  })

  it('rejects names of 100+ bytes', () => {
    expect(() => tar({ ['x'.repeat(100)]: new Uint8Array(1) })).toThrow()
  })
})

it('every resolution is one v86 can show (card max 2560×1600)', () => {
  for (const r of RESOLUTIONS) expect(r.width <= 2560 && r.height <= 1600, r.label).toBe(true)
})

it('every font in FONTS has a pf2 in public/fonts that GRUB knows by that name', () => {
  expect(FONT_FILES).toHaveLength(FONTS.length)
  FONTS.forEach((name, i) => {
    const pf2 = readFileSync(join('public/fonts', FONT_FILES[i]), 'latin1')
    expect(pf2, FONT_FILES[i]).toContain(`NAME\0\0\0${String.fromCharCode(name.length + 1)}${name}\0`)
  })
})

describe('buildDisk', () => {
  const fonts = Object.fromEntries(FONT_FILES.map(f => [f, new TextEncoder().encode(`font ${f}`)]))
  const res = RESOLUTIONS[0]
  const files = untar(buildDisk(defaultTheme, res, fonts))

  it('holds grub.cfg, theme.txt and every font', () => {
    expect(Object.keys(files).sort()).toEqual(['grub.cfg', 'theme.txt', ...FONT_FILES].sort())
    expect(files['theme.txt']).toBe(toThemeTxt(defaultTheme))
    for (const f of FONT_FILES) expect(files[f]).toBe(`font ${f}`)
  })

  it('grub.cfg sets the gfxmode, loads every font and the theme, and has menu entries', () => {
    const cfg = files['grub.cfg']
    expect(cfg).toContain(`set gfxmode=${res.width}x${res.height}`)
    for (const f of FONT_FILES) expect(cfg).toContain(`loadfont /${f}`)
    expect(cfg).toContain('set theme=/theme.txt')
    expect(cfg).toMatch(/^menuentry /m)
  })
})
