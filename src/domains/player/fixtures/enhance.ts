/**
 * Image enhancement fixtures: MEJORA ticket, panel and overlays.
 *
 * @module domains/player/fixtures/enhance
 */
import type { EnhanceTicketProps } from '@player/components/EnhanceTicket'
import { detectCapabilities } from '@player/filters/capabilities'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { buildEnhanceMenu } from '@player/utils/enhance-menu'

const noop = () => {}

/** A device with every implemented option available. */
export const enhanceCapsFixture = detectCapabilities({
  webgpu: false,
  webgl2: true,
})

/** A device without graphics acceleration. */
export const enhanceNoCapsFixture = detectCapabilities({
  webgpu: false,
  webgl2: false,
})

/** The ticket while the filters are off, on a 720p source. */
export const enhanceTicketFixture: EnhanceTicketProps = {
  value: 'Off',
  isActive: false,
  menu: buildEnhanceMenu({
    settings: DEFAULT_FILTER_SETTINGS,
    caps: enhanceCapsFixture,
    sourceHeight: 720,
  }),
  onChoose: noop,
  onOpenSettings: noop,
}
