/**
 * Public exports for the episode source switch unit.
 *
 * @module domains/player/engines/episode/switch
 */
export { waitForPaintedFrame } from './paint'
export { pickLanguage, rememberLanguage } from './pick-language'
export {
  createSourceSwitch,
  type SourceSwitch,
  type SourceSwitcher,
} from './switch-source'
