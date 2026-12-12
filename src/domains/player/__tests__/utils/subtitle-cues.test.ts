/**
 * Unit tests for the subtitle cue parsing and layout (E11).
 *
 * @module domains/player/__tests__/utils
 */
import { describe, expect, it } from 'vitest'
import {
  type CueLike,
  layoutCues,
  parseCueText,
} from '@player/utils/subtitle-cues'

const cue = (over: Partial<CueLike> = {}): CueLike => ({
  text: 'Hola',
  line: 'auto',
  snapToLines: true,
  position: 'auto',
  size: 100,
  align: 'center',
  ...over,
})

const plain = { isItalic: false, isBold: false, isUnderline: false }

describe('parseCueText', () => {
  it('keeps italic, bold and underline runs and drops every other tag', () => {
    const [line] = parseCueText(
      '<i>a</i> <v Maria><c.yellow>b</c></v><b><u>c</u></b>'
    )
    expect(line).toEqual([
      { ...plain, text: 'a', isItalic: true },
      { ...plain, text: ' ' },
      { ...plain, text: 'b' },
      { ...plain, text: 'c', isBold: true, isUnderline: true },
    ])
  })

  it('splits lines and decodes entities', () => {
    const lines = parseCueText('Tom &amp; Jerry\n&lt;fin&gt;&nbsp;ok')
    expect(lines.map((l) => l.map((r) => r.text).join(''))).toEqual([
      'Tom & Jerry',
      '<fin> ok',
    ])
  })

  it('never lets markup through as text', () => {
    const [line] = parseCueText('<script>x</script>y')
    expect(line?.map((r) => r.text).join('')).toBe('xy')
  })
})

describe('layoutCues', () => {
  it('stacks automatic cues', () => {
    const { stacked, placed } = layoutCues([
      cue({ text: 'a' }),
      cue({ text: 'b' }),
    ])
    expect(placed).toHaveLength(0)
    expect(stacked.map((c) => c.textAlign)).toEqual(['center', 'center'])
  })

  it('places a percentage line from the top (snapToLines off)', () => {
    const { placed } = layoutCues([cue({ line: 10, snapToLines: false })])
    expect(placed[0]?.anchor).toEqual({ edge: 'top', offset: 10 })
  })

  it('places a negative snapped line from the bottom', () => {
    const { placed } = layoutCues([cue({ line: -2 })])
    expect(placed[0]?.anchor.edge).toBe('bottom')
    expect(placed[0]?.anchor.offset).toBeGreaterThan(0)
  })

  it('anchors the box horizontally by alignment, size and position', () => {
    const base = { line: 5, snapToLines: false, size: 50 }
    const { placed } = layoutCues([
      cue({ ...base, position: 25, align: 'left' }),
      cue({ ...base, position: 80, align: 'right' }),
      cue({ ...base, size: 40, align: 'center' }),
    ])
    expect(placed.map((c) => [c.left, c.width, c.textAlign])).toEqual([
      [25, 50, 'left'],
      [30, 50, 'right'],
      [30, 40, 'center'],
    ])
  })

  it('keeps the box inside the video', () => {
    const { placed } = layoutCues([
      cue({
        line: 5,
        snapToLines: false,
        size: 60,
        position: 95,
        align: 'left',
      }),
    ])
    expect(placed[0]?.left).toBe(40)
  })
})
