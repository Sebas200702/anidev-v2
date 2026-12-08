/**
 * Realistic payload that satisfies `userProfileResponseSchema`.
 *
 * @module domains/user/__tests__/fixtures/user-profile-response-fixtures
 */

export const userProfileFixture = {
  id: 'bob',
  avatar: '/media/avatars/bob.webp',
  banner: null,
  name: 'Bob',
  lastName: 'Builder',
  birthday: '1990-04-01',
  gender: 'male',
  preferences: {
    fanaticLevel: 'high',
    frequency: 'weekly',
    preferredFormat: 'TV',
    favoriteGenres: [1, 2],
    favoriteStudios: [3],
    favoriteAnimes: [4],
  },
  history: { watchedAnimes: [1, 5] },
}
