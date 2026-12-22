/**
 * Puts away what the room tells one person.
 *
 * @module domains/party/session/dismiss
 */
import { partySessionStore } from './store'

/** Puts away the cards about oneself. */
export const closeStageCards = (): void =>
  partySessionStore.setState({ denied: null, isNewHost: false })

/** Forgets why the last room ended. */
export const dismissEnding = (): void =>
  partySessionStore.setState({ ending: null })
