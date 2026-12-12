/**
 * Public exports for the MediaShell component.
 *
 * @module domains/player/components/MediaShell
 */
export { MediaShell } from './MediaShell'
export {
  computeLayerBox,
  configureLayer,
  freezeLayer,
  requestLayerSync,
  unfreezeLayer,
} from './layer-sync'
export type { LayerBox } from './layer-sync'
