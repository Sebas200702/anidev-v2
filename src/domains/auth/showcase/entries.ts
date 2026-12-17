/**
 * Showcase entries for the sign-in and registration components.
 *
 * @module domains/auth/showcase/entries
 * @see {@link module:pages/showcase}
 */
import AuthArtwork from '@auth/components/auth-artwork/auth-artwork.astro'
import AuthForm from '@auth/components/auth-form/auth-form.astro'
import AuthProviders from '@auth/components/auth-providers/auth-providers.astro'
import { authArtworkService } from '@auth/services/auth-artwork'
import { SOCIAL_PROVIDERS } from '@lib/auth/social-providers'
import type { ShowcaseEntry } from '@components/showcase'

const SLIDE = {
  title: 'Cowboy Bebop',
  href: '/anime/1/cowboy-bebop',
  bannerUrl: '/media/anime/1/background/default',
  posterUrl: '/media/anime/1/poster/small?w=152',
  score: '8.75',
  season: 'Spring 1998',
}

/** Every auth component, in index order. */
export const authShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'auth-form',
    title: 'AuthForm',
    owner: 'auth',
    summary: 'Email and password form, for signing in or creating an account.',
    component: AuthForm,
    fixture: { mode: 'login', nextHref: '/showcase' },
    controls: [
      {
        name: 'mode',
        label: 'Mode',
        kind: 'select',
        options: ['login', 'register'],
      },
      { name: 'error', label: 'Error', kind: 'text' },
    ],
    presets: [
      { label: 'sign in', values: { mode: 'login' } },
      { label: 'create account', values: { mode: 'register' } },
      {
        label: 'with error',
        values: { error: 'Invalid email or password. Try again.' },
      },
    ],
    stageClass: 'mx-auto max-w-98',
  },
  {
    slug: 'auth-providers',
    title: 'AuthProviders',
    owner: 'auth',
    summary: 'Sign-in with another account; one button per provider.',
    component: AuthProviders,
    fixture: {
      providers: SOCIAL_PROVIDERS.map((provider) => ({
        ...provider,
        href: '#',
      })),
    },
    controls: [
      { name: 'providers', label: 'Providers', kind: 'json' },
      { name: 'isCompact', label: 'Compact', kind: 'boolean' },
    ],
    stageClass: 'mx-auto max-w-98',
  },
  {
    slug: 'auth-artwork',
    title: 'AuthArtwork',
    owner: 'auth',
    summary:
      'Anime backgrounds that take turns, with the card that names each one.',
    component: AuthArtwork,
    fixture: { slides: [SLIDE] },
    controls: [{ name: 'slides', label: 'Slides', kind: 'json' }],
    load: async () => {
      const slides = await authArtworkService.getSlides()
      return slides.length > 0 ? { slides } : undefined
    },
    stageClass: '*:relative! *:inset-auto! *:h-100!',
  },
]
