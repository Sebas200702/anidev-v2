/**
 * CPU reference outputs for `check-player-filters.mjs`.
 *
 * Independent of the app code: it reads the vendored Anime4K shader text with
 * its own small interpreter (3x3 convolutions written as `mat4 * vec4` sums,
 * ReLU split, depth-to-space) and re-implements AMD's RCAS from `ffx_fsr1.h`.
 * Images are `{ w, h, data }` with `data` an RGBA Float32Array in 0-1, row 0
 * at the top (the orientation mpv and the pipeline use).
 */

import { at, bilinear } from './player-filters-image.mjs'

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

/** Splits a `//!NAME rest` directive line, or returns null for plain code. */
function parseMeta(line) {
  if (!line.startsWith('//!')) return null
  const word = /^\w+/.exec(line.slice(3))
  if (!word) return null
  return { name: word[0], rest: line.slice(3 + word[0].length) }
}

function parseBlocks(text) {
  const blocks = []
  for (const part of text.split(/^\/\/!DESC.*$/m).slice(1)) {
    const lines = part.split(/\r?\n/)
    const block = { binds: [], save: '', width: '', height: '', body: [] }
    for (const line of lines) {
      const meta = parseMeta(line)
      if (!meta) block.body.push(line)
      else if (meta.name === 'BIND') block.binds.push(meta.rest.trim())
      else if (meta.name === 'SAVE') block.save = meta.rest.trim()
      else if (meta.name === 'WIDTH') block.width = meta.rest
      else if (meta.name === 'HEIGHT') block.height = meta.rest
    }
    blocks.push(block)
  }
  return blocks
}

const DEFINE = /^#define (\w+)(\([^)]*\))? \((max\()?(-?)\(?(\w+?)_tex(Off)?\(/
const TERM = /result\s*\+?=\s*mat4\(([^)]*)\)\s*\*\s*(\w+)(\([^)]*\))?;/
const OFFSET = /^\(\s*(-?[\d.e-]+),\s*(-?[\d.e-]+)\)$/
const BIAS = /result\s*\+=\s*vec4\(([^)]*)\);/

const getRelu = (define) => {
  if (!define[3]) return null
  return define[4] ? 'neg' : 'pos'
}

/** Reads the `#define` accessors, matrix terms and flags of one block. */
function scanBlock(body) {
  const defs = {}
  const terms = []
  let bias = [0, 0, 0, 0]
  let depthToSpace = false
  let addMain = false
  for (const line of body) {
    const define = DEFINE.exec(line)
    if (define) {
      defs[define[1]] = {
        texture: define[5],
        relu: getRelu(define),
        offset: Boolean(define[6]),
      }
      continue
    }
    const term = TERM.exec(line)
    const offset = term?.[3] ? OFFSET.exec(term[3]) : null
    if (term && (!term[3] || offset)) {
      terms.push({
        m: term[1].split(',').map(Number),
        def: term[2],
        dx: Number(offset?.[1] ?? 0),
        dy: Number(offset?.[2] ?? 0),
      })
    }
    const b = BIAS.exec(line)
    if (b) bias = b[1].split(',').map(Number)
    if (/fract\(/.test(line)) depthToSpace = true
    if (/return result \+ MAIN_tex/.test(line)) addMain = true
  }
  return { defs, terms, bias, depthToSpace, addMain }
}

const applyRelu = (relu, s) => {
  if (relu === 'pos') return Math.max(s, 0)
  return relu === 'neg' ? Math.max(-s, 0) : s
}

/** One output pixel of a convolution block. */
function convolve(scan, textures, x, y) {
  const px = [...scan.bias]
  for (const t of scan.terms) {
    const def = scan.defs[t.def]
    const src = textures[def.texture]
    const v = at(src, x + t.dx, y + t.dy).map((s) => applyRelu(def.relu, s))
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) px[r] += t.m[c * 4 + r] * v[c]
    }
  }
  if (!scan.addMain) return px
  const main = at(textures.MAIN, x, y)
  return px.map((v, i) => v + main[i])
}

/** One output pixel of the depth-to-space block. */
function depthToSpacePixel(block, textures, x, y, width, height) {
  const last = textures[block.binds[1]]
  const c = at(last, x >> 1, y >> 1)[(y & 1) * 2 + (x & 1)]
  const main = bilinear(textures.MAIN, (x + 0.5) / width, (y + 0.5) / height)
  return main.map((v) => v + c)
}

function runBlock(block, textures, width, height) {
  const scan = scanBlock(block.body)
  const out = {
    w: width,
    h: height,
    data: new Float32Array(width * height * 4),
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = scan.depthToSpace
        ? depthToSpacePixel(block, textures, x, y, width, height)
        : convolve(scan, textures, x, y)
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
