/**
 * Shared GLSL ES 3.00 pieces of the WebGL2 backend.
 *
 * @module domains/player/filters/webgl/shaders/common
 */

/**
 * Fullscreen triangle; `v_uv` spans 0-1 over the visible area with `v = 0` at
 * the top of the image, like WebGPU and mpv. The sources are uploaded without
 * a vertical flip, so the pass that draws into the canvas sets `u_flip` to
 * -1 (the canvas has its origin at the bottom).
 */
export const VERTEX_SOURCE = `#version 300 es
uniform float u_flip;
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p.x * 2.0 - 1.0, (p.y * 2.0 - 1.0) * u_flip, 0.0, 1.0);
}
`

/** Prefix of every fragment shader: uniforms and helpers. */
export const FRAGMENT_HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D u_src;
uniform vec2 u_srcSize;
uniform vec2 u_dstSize;
uniform float u_strength;
in vec2 v_uv;
out vec4 o_color;
vec3 tex(ivec2 base, ivec2 o) {
  ivec2 s = ivec2(u_srcSize);
  return texelFetch(u_src, clamp(base + o, ivec2(0), s - 1), 0).rgb;
}
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
`

/** Plain copy, used when no pass is configured. */
export const COPY_BODY = `
void main() { o_color = vec4(texture(u_src, v_uv).rgb, 1.0); }
`
