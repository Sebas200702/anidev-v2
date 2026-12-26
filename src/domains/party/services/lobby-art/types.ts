/**
 * @module domains/party/services/lobby-art/types
 */

export type LobbyArtKind = 'anime' | 'music' | 'manga'

/** One title shown on a card of the lobby. */
export interface LobbyArtPick {
  label: string
  imageUrl: string
}

export type LobbyArt = Partial<Record<LobbyArtKind, LobbyArtPick>>
