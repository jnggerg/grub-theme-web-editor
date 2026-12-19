import { describe, expect, it } from 'vitest'
import { defaultTheme, type Theme } from '../src/theme/model'
import { toThemeTxt } from '../src/theme/toThemeTxt'

const base: Theme = { name: 't', global: {}, components: [] }
const box = { left: 0, top: 12.5, width: 33.333, height: 100 }

describe('toThemeTxt', () => {
  it('writes global properties as `key: value`', () => {
    expect(toThemeTxt({ ...base, global: { 'title-text': 'Hi', 'desktop-color': '#000' } })).toBe(
      'title-text: "Hi"\ndesktop-color: "#000"\n',
    )
  })

  it('writes components with percent box, quoted strings, bare numbers and booleans', () => {
    const txt = toThemeTxt({
      ...base,
      components: [{ type: 'progress_bar', box, props: { id: '__timeout__', item_height: 44, show_text: false } }],
    })
    expect(txt).toBe(
      '+ progress_bar {\n  left = 0%\n  top = 13%\n  width = 33%\n  height = 100%\n' +
        '  id = "__timeout__"\n  item_height = 44\n  show_text = false\n}\n',
    )
  })

  it('nests container children', () => {
    const txt = toThemeTxt({
      ...base,
      components: [{ type: 'vbox', box, props: {}, children: [{ type: 'label', box, props: { text: 'x' } }] }],
    })
    expect(txt).toContain('+ vbox {\n')
    expect(txt).toContain('  + label {\n    left = 0%\n')
    expect(txt).toContain('    text = "x"\n  }\n}\n')
  })

  it('rejects values GRUB cannot parse', () => {
    expect(() => toThemeTxt({ ...base, global: { 'title-text': 'say "hi"' } })).toThrow(/quotes/)
    expect(() => toThemeTxt({ ...base, global: { 'title-text': 'a\nb' } })).toThrow(/newlines/)
  })

  it('serialises the default theme', () => {
    expect(toThemeTxt(defaultTheme)).toMatchSnapshot()
  })
})
