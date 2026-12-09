/**
 * Typed Video.js 10 player instance shared by the episode player components.
 *
 * @module anime/components/videojs-episode-player/store
 * @remarks
 * `createPlayer` returns a typed `usePlayer`; the bare `usePlayer` exported by
 * `@videojs/react` is untyped, so every component imports it from here.
 */
import { createPlayer } from '@videojs/react'
import { videoFeatures } from '@videojs/react/video'

export const { Player, usePlayer } = createPlayer({ features: videoFeatures })
