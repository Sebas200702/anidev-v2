/**
 * CAS and RCAS fragment bodies (GLSL ES 3.00).
 *
 * @module domains/player/filters/webgl/shaders/sharpen
 */

/**
 * Contrast adaptive sharpening on the cross neighbourhood. The input is
 * sampled with linear filtering, so it also acts as a light upscaler.
 */
export const CAS_BODY = `
void main() {
  vec2 px = 1.0 / u_dstSize;
  vec3 e = texture(u_src, v_uv).rgb;
  vec3 b = texture(u_src, v_uv + vec2(0.0, -px.y)).rgb;
  vec3 d = texture(u_src, v_uv + vec2(-px.x, 0.0)).rgb;
  vec3 f = texture(u_src, v_uv + vec2(px.x, 0.0)).rgb;
  vec3 h = texture(u_src, v_uv + vec2(0.0, px.y)).rgb;
  vec3 mn = min(min(min(d, e), min(f, b)), h);
  vec3 mx = max(max(max(d, e), max(f, b)), h);
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0));
  float peak = -1.0 / mix(8.0, 5.0, u_strength);
  vec3 w = amp * peak;
  vec3 col = (b * w + d * w + f * w + h * w + e) / (1.0 + 4.0 * w);
  o_color = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

/** Robust contrast adaptive sharpening, the FSR 1.0 sharpen stage. */
export const RCAS_BODY = `
void main() {
  ivec2 p = ivec2(floor(v_uv * u_srcSize));
  vec3 b = tex(p, ivec2(0, -1));
  vec3 d = tex(p, ivec2(-1, 0));
  vec3 e = tex(p, ivec2(0, 0));
  vec3 f = tex(p, ivec2(1, 0));
  vec3 h = tex(p, ivec2(0, 1));
  vec3 mn = min(min(b, d), min(f, h));
  vec3 mx = max(max(b, d), max(f, h));
  vec3 hitMin = mn / (4.0 * mx + 1e-5);
  vec3 hitMax = (1.0 - mx) / (4.0 * mn - 4.0 - 1e-5);
  vec3 lobeRgb = max(-hitMin, hitMax);
  float con = exp2(-2.0 * (1.0 - u_strength));
  float lobe = max(-0.1875, min(max(lobeRgb.r, max(lobeRgb.g, lobeRgb.b)), 0.0)) * con;
  vec3 col = (lobe * (b + d + f + h) + e) / (4.0 * lobe + 1.0);
  o_color = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`
