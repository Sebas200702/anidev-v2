/**
 * Playing another cut than the room because nothing here matches it.
 *
 * @module domains/player/engines/episode/room-align/apart
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EpisodeContext } from '@player/engines/episode/context'
import { patchSession } from '@player/engines/episode/session'

const NOTICE_MS = 6000

/** Any source will do from here on, until the room changes version. */
export const goApart = (ctx: EpisodeContext): void => {
  ctx.isApart = true
  const notice = clientText(
    'This server is cut differently: you may be off by some seconds'
  )
  patchSession({ notice })
  setTimeout(() => patchSession({ notice: undefined }), NOTICE_MS)
}
