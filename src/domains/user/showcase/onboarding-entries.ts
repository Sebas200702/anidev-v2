/**
 * Showcase entries of the onboarding components.
 *
 * @module domains/user/showcase/onboarding-entries
 */
import type { ShowcaseEntry } from '@components/showcase'
import { booleanControl, textControl } from '@components/showcase/controls'
import { FavoriteCard } from '@user/components/onboarding-favorites'
import { ProfileCard } from '@user/components/onboarding-habits'
import { OnboardingProgress } from '@user/components/onboarding-step'
import { GenreTile } from '@user/components/onboarding-taste'
import { ThemeOption } from '@user/components/onboarding-theme'

export const onboardingShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'onboarding-progress',
    title: 'OnboardingProgress',
    owner: 'user',
    summary: 'Position in the onboarding, one bar per step.',
    component: OnboardingProgress,
    fixture: { number: 2, total: 4 },
    controls: [
      { name: 'number', label: 'Step', kind: 'number' },
      { name: 'total', label: 'Total', kind: 'number' },
    ],
    stageClass: 'mx-auto max-w-98',
  },
  {
    slug: 'genre-tile',
    title: 'GenreTile',
    owner: 'user',
    summary: 'Genre to like: the artwork of an anime with its name below.',
    component: GenreTile,
    fixture: {
      genre: {
        id: 10,
        name: 'Fantasy',
        imageUrl: '/media/anime/52991/poster/large',
      },
    },
    controls: [
      { name: 'genre.name', label: 'Name', kind: 'text' },
      { name: 'genre.imageUrl', label: 'Image', kind: 'text' },
      { name: 'isChecked', label: 'Liked', kind: 'boolean' },
    ],
    presets: [{ label: 'liked', values: { isChecked: 'true' } }],
    stageClass: 'mx-auto max-w-72',
  },
  {
    slug: 'favorite-card',
    title: 'FavoriteCard',
    owner: 'user',
    summary: 'Anime, manga or song to mark: a vertical card as a toggle.',
    component: FavoriteCard,
    fixture: {
      item: {
        key: 'anime:52991',
        title: 'Sousou no Frieren',
        artist: '',
        meta: 'TV · 2023 · 28 EP',
        imageUrl: '/media/anime/52991/poster/large?w=320',
        score: '9.3',
      },
    },
    controls: [
      textControl('item.title', 'Title'),
      textControl('item.artist', 'Artist'),
      textControl('item.meta', 'Meta'),
      textControl('item.score', 'Score'),
      booleanControl('isPicked', 'Picked'),
      booleanControl('isSquare', 'Square'),
    ],
    presets: [{ label: 'picked', values: { isPicked: 'true' } }],
    stageClass: 'mx-auto max-w-44',
  },
  {
    slug: 'profile-card',
    title: 'ProfileCard',
    owner: 'user',
    summary: 'Profile shown beside the last onboarding step.',
    component: ProfileCard,
    fixture: {
      habits: { frequency: 'weekly', fanaticLevel: 'high' },
      profile: {
        name: 'Hana',
        avatar: '/media/character/184947/poster/large',
        banner: '/placeholder.webp',
        favorites: [],
        genres: ['Fantasy', 'Drama'],
      },
    },
    controls: [
      { name: 'profile.name', label: 'Name', kind: 'text' },
      { name: 'profile.avatar', label: 'Picture', kind: 'text' },
      { name: 'profile.banner', label: 'Banner', kind: 'text' },
    ],
  },
  {
    slug: 'theme-option',
    title: 'ThemeOption',
    owner: 'user',
    summary: 'Theme to choose, with its background and accent.',
    component: ThemeOption,
    fixture: {
      theme: {
        id: 'showcase',
        name: 'Sakura',
        hue: 350,
        intensity: 70,
        accent: '#ff7eb6',
      },
    },
    controls: [
      { name: 'theme.name', label: 'Name', kind: 'text' },
      { name: 'theme.hue', label: 'Hue', kind: 'number' },
      { name: 'theme.intensity', label: 'Intensity', kind: 'number' },
      { name: 'theme.accent', label: 'Accent', kind: 'color' },
      booleanControl('isSolid', 'Accent only'),
      { name: 'isChecked', label: 'Chosen', kind: 'boolean' },
    ],
    presets: [{ label: 'chosen', values: { isChecked: 'true' } }],
    stageClass: 'mx-auto max-w-40',
  },
]
