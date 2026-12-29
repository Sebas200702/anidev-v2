/**
 * A room opened for one title: the lobby's ticket leaves the playback page on
 * the create form (`data-start-path`).
 *
 * @module domains/party/components/create-room/start-path
 */
import { toast } from '@components/toaster'
import type { Departure } from '@party/session'
import { callParty } from '@party/session/api'
import { clientText } from '@shared/i18n/translate/client'

/** Joins the new room and puts that page on, with the room's own open call. */
export const openStartPath = async (
  code: string,
  path: string,
  departure: Departure
): Promise<void> => {
  const [{ startParty }] = await Promise.all([
    import('@party/session'),
    import('@party/components/room-surfaces'),
  ])
  await startParty(code, { items: [], position: 0 }, departure)
  const answer = await callParty('POST', `/${code}/open`, { path })
  if (!answer.data)
    toast({
      kind: 'error',
      title: clientText('The room opened without your ticket'),
    })
}
