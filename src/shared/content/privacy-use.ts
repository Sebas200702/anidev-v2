/**
 * Privacy page sections about sharing, retention and contact.
 *
 * @module shared/content/privacy-use
 */
import type { ContentSection } from '@components/prose'
import { CONTACT_EMAIL } from './constants'

export const PRIVACY_USE_SECTIONS: readonly ContentSection[] = [
  {
    id: 'sharing',
    title: 'Who else is involved',
    kanji: '共有',
    blocks: [
      {
        type: 'p',
        text: 'We do not sell or rent your data. These parties take part in running the service:',
      },
      {
        type: 'list',
        items: [
          '**Cloudflare** sits in front of the site as a CDN and proxy, so it sees the requests that reach us.',
          '**Our hosting** is a server we operate; the database, cache and uploaded images live there.',
          '**Google**, only if you choose Google sign-in: we receive your email, name and picture.',
          '**MyAnimeList and AniList**, only when you import a list: we send the public username you typed.',
          '**Episode providers** never see you: episode streams, subtitles and keys are fetched by our server and delivered through AniDev, so they only see our server.',
          '**AnimeThemes and YouTube**: your browser connects to them directly when you play theme songs and videos (AnimeThemes) or watch trailers and see their thumbnails (YouTube). They see your IP address and handle it under their own policies.',
          '**Error monitoring**: when it is enabled, technical error reports go to a self-hosted tracker we operate; credentials are removed from them.',
        ],
      },
    ],
  },
  {
    id: 'retention-and-deletion',
    title: 'Keeping and deleting data',
    kanji: '削除',
    blocks: [
      {
        type: 'p',
        text: `Account data stays while your account exists. To delete your account or any of its data, write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`,
      },
      {
        type: 'p',
        text: 'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.',
      },
    ],
  },
  {
    id: 'your-choices',
    title: 'Your choices',
    kanji: '選択',
    blocks: [
      {
        type: 'p',
        text: 'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.',
      },
    ],
  },
  {
    id: 'changes-and-contact',
    title: 'Changes and contact',
    kanji: '更新',
    blocks: [
      {
        type: 'p',
        text:
          'When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or [' +
          CONTACT_EMAIL +
          '](mailto:' +
          CONTACT_EMAIL +
          ').',
      },
    ],
  },
]
