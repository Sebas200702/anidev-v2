/**
 * Test helper: a signed episode playback payload (one softsub source, one subtitle track, one
 * language group) shared by the episode schema and route tests.
 *
 * @module test-utils/signed-playback-fixture
 */

/** 64-char hex stand-in for the stream URL HMAC. */
export const VALID_HMAC = 'a'.repeat(64)

/**
 * Builds a fresh signed playback payload.
 *
 * @param hmac - Signature segment embedded in the stream URLs.
 * @returns Playback with one `sub` source, one subtitle and one language group.
 */
export const buildSignedPlayback = (hmac: string = VALID_HMAC) => ({
  sub: [
    {
      id: '42.sun.sub',
      provider: 'sun',
      serverName: 'VidSrc',
      format: 'hls',
      quality: '1080p',
      priority: 10,
      url: `/api/stream/42.sun.sub/1700086400/${hmac}`,
      audioLanguage: 'ja',
      subtitleType: 'softsub',
      hardsubLanguage: null,
      hasSubtitles: true,
    },
  ],
  dub: [],
  subtitles: [
    {
      id: 7,
      language: 'en',
      label: 'English',
      url: `/api/stream/42.sun.sub/1700086400/${hmac}/vtt/zTlM7GtoUrCgk4IJEESVkQ`,
    },
  ],
  languages: [
    {
      kind: 'sub',
      language: 'en',
      label: 'English',
      sources: ['42.sun.sub'],
    },
  ],
})
