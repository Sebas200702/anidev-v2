/**
 * Deband fragment body with a final dither (GLSL ES 3.00).
 *
 * @module domains/player/filters/webgl/shaders/deband
 */

/**
 * Averages pairs of taps on a random ring and keeps the average only when
 * every tap is close to the centre (a gradient, not an edge), then dithers.
 */
export const DEBAND_BODY = `
void main() {
  vec2 px = 1.0 / u_srcSize;
  vec2 seed = v_uv * u_srcSize;
  vec3 c = texture(u_src, v_uv).rgb;
  float thr = mix(0.004, 0.03, u_strength);
  float rad = mix(4.0, 16.0, u_strength);
  float ang = hash(seed) * 6.2831853;
  vec3 sum = vec3(0.0);
  float maxDiff = 0.0;
  for (int i = 0; i < 4; i++) {
    float a = ang + float(i) * 1.5707963;
    float r = rad * (0.5 + 0.5 * hash(seed + float(i) * 7.31));
    vec2 o = vec2(cos(a), sin(a)) * r * px;
    vec3 s1 = texture(u_src, v_uv + o).rgb;
    vec3 s2 = texture(u_src, v_uv - o).rgb;
    sum += s1 + s2;
    maxDiff = max(maxDiff, max(length(s1 - c), length(s2 - c)));
  }
  vec3 avg = sum / 8.0;
  vec3 col = maxDiff < thr * 1.7320508 ? mix(c, avg, 0.85) : c;
  col += (hash(gl_FragCoord.xy) - 0.5) * (1.5 / 255.0);
  o_color = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`
