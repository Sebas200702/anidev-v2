/**
 * Public exports for the SubtitleOverlay component.
 *
 * @module domains/player/components/SubtitleOverlay
 */
export { SubtitleOverlay } from './SubtitleOverlay'
export type { SubtitleOverlayProps } from './SubtitleOverlay'
export {
  setSubtitlePanelOpen,
  toggleSubtitlePanel,
  useSubtitlePanelOpen,
} from './panel-store'
export { renderCues } from './render'
