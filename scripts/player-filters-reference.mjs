/**
 * CPU reference outputs for `check-player-filters.mjs`.
 *
 * Independent of the app code: it reads the vendored Anime4K shader text with
 * its own small interpreter (3x3 convolutions written as `mat4 * vec4` sums,
 * ReLU split, depth-to-space) and re-implements AMD's RCAS from `ffx_fsr1.h`.
 * Images are `{ w, h, data }` with `data` an RGBA Float32Array in 0-1, row 0
 * at the top (the orientation mpv and the pipeline use).
 */

const clampIndex = (v, max) => Math.min(Math.max(v, 0), max - 1)

/** Evaluates an RPN size such as `conv2d_tf.w 2 *`. */
function evalSize(expression, sizes) {
  const stack = []
  for (const token of expression.trim().split(/\s+/)) {
    const named = /^(\w+)\.([wh])$/.exec(token)
    if (named) stack.push(sizes[named[1]][named[2]])
    else if (token === '*') stack.push(stack.pop() * stack.pop())
    else stack.push(Number(token))
  }
  return stack[0]
}

function parseBlocks(text) {
  const blocks = []
  for (const part of text.split(/^\/\/!DESC.*$/m).slice(1)) {
    const lines = part.split(/\r?\n/)
    const block = { binds: [], save: '', width: '', height: '', body: [] }
    for (const line of lines) {
      const meta = /^\/\/!(\w+)\s*(.*)$/.exec(line)
      if (!meta) block.body.push(line)
      else if (meta[1] === 'BIND') block.binds.push(meta[2].trim())
      else if (meta[1] === 'SAVE') block.save = meta[2].trim()
      else if (meta[1] === 'WIDTH') block.width = meta[2]
      else if (meta[1] === 'HEIGHT') block.height = meta[2]
    }
    blocks.push(block)
  }
  return blocks
}

const DEFINE = /^#define (\w+)(\([^)]*\))? \((max\()?(-?)\(?(\w+?)_tex(Off)?\(/
const TERM =
  /result\s*\+?=\s*mat4\(([^)]*)\)\s*\*\s*(\w+)(?:\(\s*(-?[\d.e-]+),\s*(-?[\d.e-]+)\))?;/
const BIAS = /result\s*\+=\s*vec4\(([^)]*)\);/

const at = (image, x, y) => {
  const i = (clampIndex(y, image.h) * image.w + clampIndex(x, image.w)) * 4
  return [
    image.data[i],
    image.data[i + 1],
    image.data[i + 2],
    image.data[i + 3],
  ]
}

function bilinear(image, u, v) {
  const x = u * image.w - 0.5
  const y = v * image.h - 0.5
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const out = [0, 0, 0, 0]
  for (const [dx, dy, w] of [
    [0, 0, (1 - fx) * (1 - fy)],
    [1, 0, fx * (1 - fy)],
    [0, 1, (1 - fx) * fy],
    [1, 1, fx * fy],
  ]) {
    const p = at(image, x0 + dx, y0 + dy)
    for (let c = 0; c < 4; c++) out[c] += p[c] * w
  }
  return out
}

function runBlock(block, textures, width, height) {
  const defs = {}
  const terms = []
  let bias = [0, 0, 0, 0]
  let depthToSpace = false
  let addMain = false
  for (const line of block.body) {
    const define = DEFINE.exec(line)
    if (define) {
      defs[define[1]] = {
        texture: define[5],
        relu: define[3] ? (define[4] ? 'neg' : 'pos') : null,
        offset: Boolean(define[6]),
      }
      continue
    }
    const term = TERM.exec(line)
    if (term) {
      terms.push({
        m: term[1].split(',').map(Number),
        def: term[2],
        dx: Number(term[3] ?? 0),
        dy: Number(term[4] ?? 0),
      })
    }
    const b = BIAS.exec(line)
    if (b) bias = b[1].split(',').map(Number)
    if (/fract\(/.test(line)) depthToSpace = true
    if (/return result \+ MAIN_tex/.test(line)) addMain = true
  }
  const out = {
    w: width,
    h: height,
    data: new Float32Array(width * height * 4),
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let px
      if (depthToSpace) {
        const last = textures[block.binds[1]]
        const c = at(last, x >> 1, y >> 1)[(y & 1) * 2 + (x & 1)]
        const main = bilinear(
          textures.MAIN,
          (x + 0.5) / width,
          (y + 0.5) / height
        )
        px = main.map((v) => v + c)
      } else {
        px = [...bias]
        for (const t of terms) {
          const def = defs[t.def]
          const src = textures[def.texture]
          const v = at(src, x + t.dx, y + t.dy).map((s) =>
            def.relu === 'pos'
              ? Math.max(s, 0)
              : def.relu === 'neg'
                ? Math.max(-s, 0)
                : s
          )
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) px[r] += t.m[c * 4 + r] * v[c]
          }
        }
        if (addMain) {
          const main = at(textures.MAIN, x, y)
          px = px.map((v, i) => v + main[i])
        }
      }
      out.data.set(px, (y * width + x) * 4)
    }
  }
  return out
}

/** Runs one vendored shader file over `main`; returns the final `MAIN`. */
export function runShader(text, main) {
  const textures = { MAIN: main }
  const sizes = { MAIN: { w: main.w, h: main.h } }
  for (const block of parseBlocks(text)) {
    const w = evalSize(block.width, sizes)
    const h = evalSize(block.height, sizes)
    const result = runBlock(block, textures, w, h)
    textures[block.save] = result
    sizes[block.save] = { w, h }
  }
  return textures.MAIN
}
