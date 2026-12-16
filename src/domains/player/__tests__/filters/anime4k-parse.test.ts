import { describe, expect, it } from 'vitest'
import { evalExpression, parseHooks } from '@player/filters/anime4k/parse'

const SAMPLE = `// MIT License
// Copyright (c) bloc97

//!DESC first
//!HOOK MAIN
//!BIND MAIN
//!SAVE conv2d_tf
//!WIDTH MAIN.w
//!HEIGHT MAIN.h
//!COMPONENTS 4
#define go_0(x_off, y_off) (MAIN_texOff(vec2(x_off, y_off)))
vec4 hook() {
    return go_0(0.0, 0.0);
}
//!DESC second
//!HOOK MAIN
//!BIND MAIN
//!BIND conv2d_tf
//!SAVE MAIN
//!WIDTH conv2d_tf.w 2 *
//!HEIGHT conv2d_tf.h 2 *
//!WHEN OUTPUT.w MAIN.w / 1.200 > OUTPUT.h MAIN.h / 1.200 > *
vec4 hook() { return vec4(1.0); }
`

describe('parseHooks', () => {
  const hooks = parseHooks(SAMPLE)

  it('splits the file into one pass per DESC block, skipping the licence', () => {
    expect(hooks.map((h) => h.desc)).toEqual(['first', 'second'])
  })

  it('reads binds, save, sizes and the optional condition', () => {
    expect(hooks[0]).toMatchObject({
      binds: ['MAIN'],
      save: 'conv2d_tf',
      width: 'MAIN.w',
      when: null,
    })
    expect(hooks[1]).toMatchObject({
      binds: ['MAIN', 'conv2d_tf'],
      save: 'MAIN',
      width: 'conv2d_tf.w 2 *',
      when: 'OUTPUT.w MAIN.w / 1.200 > OUTPUT.h MAIN.h / 1.200 > *',
    })
  })

  it('keeps the body without metadata', () => {
    expect(hooks[0].body).toContain('#define go_0')
    expect(hooks[0].body).toContain('vec4 hook()')
    expect(hooks[0].body).not.toContain('//!')
  })
})

describe('evalExpression', () => {
  const sizes = {
    MAIN: { width: 1280, height: 720 },
    OUTPUT: { width: 1920, height: 1080 },
  }

  it('evaluates sizes in RPN', () => {
    expect(evalExpression('MAIN.w 2 *', sizes)).toBe(2560)
    expect(evalExpression('MAIN.h', sizes)).toBe(720)
  })

  it('evaluates the upscale condition', () => {
    const when = 'OUTPUT.w MAIN.w / 1.200 > OUTPUT.h MAIN.h / 1.200 > *'
    expect(evalExpression(when, sizes)).toBe(1)
    expect(
      evalExpression(when, { ...sizes, OUTPUT: { width: 1400, height: 800 } })
    ).toBe(0)
  })

  it('rejects an unknown token', () => {
    expect(() => evalExpression('MAIN.w foo', sizes)).toThrow()
  })
})
