/**
 * Icon of each format tile.
 *
 * @module domains/anime/components/anime-landing/constants
 */
import {
  IconDeviceTv,
  IconDisc,
  IconMovie,
  IconMusic,
  IconStarFilled,
  IconWorld,
} from '@components/icon/icons'

export const FORMAT_ICONS: Record<string, typeof IconDeviceTv> = {
  TV: IconDeviceTv,
  Movie: IconMovie,
  ONA: IconWorld,
  OVA: IconDisc,
  Special: IconStarFilled,
  Music: IconMusic,
}
