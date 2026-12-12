/**
 * Pass lists and sizes used by `check-player-filters.mjs`.
 */

const pass = (id, scale, strength = 1) => ({ id, strength, scale })
const A4K = (size) => [
  pass(`anime4k-restore-${size}`, 'source'),
  pass(`anime4k-upscale-${size}`, 'double'),
  pass('fit', 'output'),
]

/** Every pass, over a banded gradient with a hard edge. */
export const PASSES = {
  copy: [],
  deblock: [pass('deblock', 'source', 0.65)],
  denoise: [pass('denoise', 'source', 0.65)],
  deband: [pass('deband', 'source')],
  cas: [pass('cas', 'output')],
  fsr: [
    pass('deband', 'source', 0.65),
    pass('easu', 'output'),
    pass('rcas', 'output', 0.65),
  ],
  'anime4k-S': A4K('s'),
  'anime4k-M': A4K('m'),
}

/** Frame-time cases: realistic source and output sizes. */
export const TIMED = {
  'copy 360p>720p': { passes: [], source: [640, 360], out: [1280, 720] },
  'fsr 360p>720p': { passes: PASSES.fsr, source: [640, 360], out: [1280, 720] },
  'fsr 720p>1080p': {
    passes: PASSES.fsr,
    source: [1280, 720],
    out: [1920, 1080],
  },
  'anime4k-S 360p>720p': {
    passes: A4K('s'),
    source: [640, 360],
    out: [1280, 720],
  },
  'anime4k-M 360p>720p': {
    passes: A4K('m'),
    source: [640, 360],
    out: [1280, 720],
  },
  'anime4k-S 720p>1080p': {
    passes: A4K('s'),
    source: [1280, 720],
    out: [1920, 1080],
  },
}

/** Size of the fixture frame compared with the CPU reference. */
export const REFERENCE_SIZE = [48, 27]
