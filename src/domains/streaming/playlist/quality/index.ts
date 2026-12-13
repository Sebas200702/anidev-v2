/**
 * Public exports for the HLS quality normalization unit.
 *
 * @module domains/streaming/playlist/quality
 */
export { classifyPlaylist } from './classifier'
export { SIBLING_STRIPPED_ATTRIBUTES, SYNTH_ATTRIBUTES } from './constants'
export {
  estimateBandwidth,
  inferHeight,
  parsePlaylist,
  stripAttributes,
} from './helpers'
export { annotateResolutions, scaleBandwidth, synthesizeMaster } from './master'
export { buildSiblingCandidates, planSiblings } from './siblings'
export type {
  ClassifyInput,
  HlsVariant,
  ParsedPlaylist,
  QualityCase,
  SiblingCandidate,
  SiblingPlan,
  SynthVariant,
} from './types'
