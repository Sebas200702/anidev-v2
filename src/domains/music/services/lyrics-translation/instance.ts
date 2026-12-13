/**
 * Translator wired from the environment (off without `LYRICS_TRANSLATION_URL`).
 *
 * @module domains/music/services/lyrics-translation/instance
 */
import { env } from '@config/env'
import { musicLyricsTranslationCache } from '@music/cache/music-lyrics-translation'
import { createLibreTranslateProvider } from './libre-translate'
import { createLyricsTranslationService } from './service'
import type { LyricsTranslator } from './service'

/** Singleton wired from the environment. */
export const lyricsTranslationService: LyricsTranslator =
  createLyricsTranslationService({
    cache: musicLyricsTranslationCache,
    provider: env.LYRICS_TRANSLATION_URL
      ? createLibreTranslateProvider({
          url: env.LYRICS_TRANSLATION_URL,
          apiKey: env.LYRICS_TRANSLATION_API_KEY,
        })
      : undefined,
  })
