/**
 * Realistic payloads that satisfy the music response schemas.
 *
 * @module domains/music/__tests__/fixtures/music-response-fixtures
 */

export const musicDetailsFixture = {
  title: 'Tank!',
  type: 'opening',
  typeCode: 'OP',
  album: 'Cowboy Bebop',
  releaseDate: '1998-05-21',
  versions: [
    {
      musicId: 7,
      version: 1,
      versionId: 70,
      resolutions: [
        {
          resolution: '720p',
          audioUrl: 'https://cdn.example.com/a.mp3',
          videoUrl: 'https://cdn.example.com/v.webm',
          songId: 700,
        },
      ],
    },
  ],
  artist: [{ id: 5, name: 'The Seatbelts', malId: 11 }],
  streams: [
    {
      provider: 'spotify',
      url: 'https://open.spotify.com/track/1',
      externalId: '1',
      country: null,
    },
  ],
}

export const musicCardFixture = {
  id: 7,
  title: 'Tank!',
  type: 'opening',
  typeCode: 'OP',
  artists: [{ id: 5, name: 'The Seatbelts', malId: 11 }],
  coverUrl: '/media/music/7/cover?w=160',
  audioUrl: '/media/music/7/audio',
  streams: [{ provider: 'spotify', url: 'https://open.spotify.com/track/1' }],
  anime: { malId: 1, title: 'Cowboy Bebop' },
  isPlayable: true,
}
