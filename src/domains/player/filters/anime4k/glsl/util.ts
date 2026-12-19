/**
 * Translation of an mpv hook pass into a GLSL ES 3.00 fragment shader.
 *
 * @module domains/player/filters/anime4k/glsl/util
 */
import { hoistTaps } from '@player/filters/anime4k/taps'
import type { HookPass } from '@player/filters/anime4k/types'

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 o_color;
vec4 relu(vec4 v) { return max(v, vec4(0.0)); }
`

/** Uniform name of the sampler bound to a texture name. */
export const samplerName = (texture: string): string => `${texture}_raw`

const prelude = (name: string) => `uniform sampler2D ${samplerName(name)};
#define ${name}_pos v_uv
#define ${name}_size vec2(textureSize(${samplerName(name)}, 0))
#define ${name}_pt (vec2(1.0) / ${name}_size)
vec4 ${name}_tex(vec2 p) { return texture(${samplerName(name)}, p); }
vec4 ${name}_texOff(vec2 o) { return ${name}_tex(${name}_pos + ${name}_pt * o); }
`

/**
 * Builds the fragment shader of one pass.
 *
 * @remarks Every bound texture becomes a sampler plus the mpv helpers
 * (`name_pos`, `name_size`, `name_pt`, `name_tex`, `name_texOff`). The body
 * of the original shader is kept, with its texture reads shared
 * (`hoistTaps`).
 */
export function hookToGlsl(hook: HookPass): string {
  const binds = [...new Set(hook.binds)]
  return `${HEADER}${binds.map(prelude).join('')}${hoistTaps(hook)}
void main() { o_color = hook(); }
`
}
