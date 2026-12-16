/**
 * Illustrations of the Open Graph cards, drawn as SVG strings.
 *
 * @module domains/seo/constants/og-image/illustrations
 * @remarks No external assets: satori embeds them as `<img>` data URIs and
 * sharp rasterizes them with the rest of the card. Everything is computed
 * from the tokens, so a re-theme only touches `tokens.ts`.
 */
import { OG_COLORS, OG_LAYOUT, OG_SIZE } from './tokens'

const { width: W, height: H } = OG_SIZE
const { artCenter: C, slab } = OG_LAYOUT

const toDataUri = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const f = (n: number): string => n.toFixed(1)

/** Four-point sparkle centred on `x, y`. */
const sparkle = (x: number, y: number, r: number, fill: string): string =>
  `<path d="M${f(x)} ${f(y - r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)}Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z" fill="${fill}"/>`

/** Action lines radiating from the art centre. */
const speedLines = (): string => {
  const lines: string[] = []
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const heavy = i % 3 === 0
    const r0 = 250 + (i % 4) * 24
    const x0 = C.x + Math.cos(a) * r0
    const y0 = C.y + Math.sin(a) * r0
    const x1 = C.x + Math.cos(a) * 1200
    const y1 = C.y + Math.sin(a) * 1200
    lines.push(
      `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${OG_COLORS.ink}" stroke-width="${heavy ? 4 : 1.5}" opacity="${heavy ? 0.22 : 0.14}"/>`
    )
  }
  return lines.join('')
}

/** Manga halftone: dots that shrink away from a corner. */
const halftone = (cx: number, cy: number, reach: number): string => {
  const dots: string[] = []
  const step = 20
  for (let y = 0; y <= H; y += step) {
    for (let x = 0; x <= W; x += step) {
      const offset = (y / step) % 2 ? step / 2 : 0
      const px = x + offset
      const d = Math.hypot(px - cx, y - cy)
      const r = 7.5 * (1 - d / reach)
      if (r > 0.9) dots.push(`<circle cx="${px}" cy="${y}" r="${f(r)}"/>`)
    }
  }
  return `<g fill="${OG_COLORS.accentBright}" opacity="0.42">${dots.join('')}</g>`
}

/** Corner registration mark (crosshair in a circle). */
const regMark = (x: number, y: number): string =>
  `<g stroke="${OG_COLORS.textSubtle}" stroke-width="1.5" fill="none" opacity="0.7"><circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 14} ${y}H${x + 14}M${x} ${y - 14}V${y + 14}"/></g>`

/**
 * Full-canvas backdrop: brand slab with halftone and speed lines, a bright
 * edge stripe, registration marks and sparkles.
 */
export const buildBackdropSvg = (): string => {
  const poly = `${slab.top},0 ${W},0 ${W},${H} ${slab.bottom},${H}`
  const edge = `${slab.top - 16},0 ${slab.top},0 ${slab.bottom},${H} ${slab.bottom - 16},${H}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${OG_COLORS.accent}"/><stop offset="1" stop-color="${OG_COLORS.accentDeep}"/></linearGradient><clipPath id="c"><polygon points="${poly}"/></clipPath></defs><polygon points="${poly}" fill="url(#s)" opacity="0.88"/><g clip-path="url(#c)">${speedLines()}${halftone(W, H, 560)}${halftone(slab.top + 10, 0, 300)}</g><polygon points="${edge}" fill="${OG_COLORS.accentBright}"/>${regMark(30, 30)}${regMark(W - 30, 30)}${regMark(30, H - 30)}${regMark(W - 30, H - 30)}${sparkle(690, 96, 18, OG_COLORS.text)}${sparkle(1132, 560, 26, OG_COLORS.text)}${sparkle(1150, 120, 12, OG_COLORS.ink)}${sparkle(612, 520, 10, OG_COLORS.ink)}${sparkle(40, 250, 9, OG_COLORS.ink)}<rect width="${W}" height="8" fill="${OG_COLORS.accent}"/></svg>`
}

/** The backdrop markup, built once. */
export const OG_BACKDROP_SVG = buildBackdropSvg()

/** Data URI of {@link OG_BACKDROP_SVG}. */
export const OG_BACKDROP_DATA_URI = toDataUri(OG_BACKDROP_SVG)

/** 16-point starburst for the score badge (140x140), with a hard shadow. */
export const OG_STARBURST_DATA_URI = (() => {
  const pts = (cx: number, cy: number): string =>
    Array.from({ length: 32 }, (_, i) => {
      const r = i % 2 ? 54 : 68
      const a = (i / 32) * Math.PI * 2 - Math.PI / 2
      return `${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`
    }).join(' ')
  return toDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 150 150"><polygon points="${pts(76, 76)}" fill="${OG_COLORS.surface}"/><polygon points="${pts(70, 70)}" fill="${OG_COLORS.highlight}" stroke="${OG_COLORS.surface}" stroke-width="3" stroke-linejoin="round"/></svg>`
  )
})()

/** Vinyl record (440x440): grooves, sheen and a brand label. */
export const OG_VINYL_DATA_URI = (() => {
  const grooves = Array.from(
    { length: 14 },
    (_, i) =>
      `<circle cx="220" cy="220" r="${86 + i * 9}" fill="none" stroke="#222" stroke-width="${i % 3 ? 1.5 : 3}"/>`
  ).join('')
  return toDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="440" viewBox="0 0 440 440"><circle cx="220" cy="220" r="216" fill="#0c0c0c" stroke="#333" stroke-width="3"/>${grooves}<path d="M80 130A160 160 0 0 1 200 62" stroke="#fff" stroke-width="10" fill="none" opacity="0.08" stroke-linecap="round"/><path d="M360 310A160 160 0 0 1 240 378" stroke="#fff" stroke-width="10" fill="none" opacity="0.08" stroke-linecap="round"/><circle cx="220" cy="220" r="66" fill="${OG_COLORS.accent}"/><circle cx="220" cy="220" r="56" fill="none" stroke="${OG_COLORS.accentBright}" stroke-width="2" stroke-dasharray="4 5"/>${sparkle(220, 196, 14, OG_COLORS.text)}<circle cx="220" cy="220" r="9" fill="${OG_COLORS.surface}"/></svg>`
  )
})()
