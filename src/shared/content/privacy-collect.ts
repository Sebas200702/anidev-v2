/**
 * Privacy page sections about what is collected and stored.
 *
 * @module shared/content/privacy-collect
 */
import type { ContentSection } from '@components/prose'
import {
  IconCoinOff,
  IconCookie,
  IconDatabase,
  IconDeviceDesktop,
  IconDeviceFloppy,
  IconKey,
  IconLanguage,
  IconListCheck,
  IconListDetails,
  IconMusic,
  IconPhoto,
  IconSearch,
  IconUserCircle,
  IconUserOff,
  IconUsersGroup,
  IconVideo,
} from '@tabler/icons-react'

export const PRIVACY_COLLECT_SECTIONS: readonly ContentSection[] = [
  {
    id: 'summary',
    icon: IconListDetails,
    title: 'In short',
    kanji: '要約',
    blocks: [
      {
        type: 'summary',
        items: [
          {
            icon: IconUserOff,
            title: 'No account needed',
            text: 'You can browse and watch without an account.',
          },
          {
            icon: IconDatabase,
            title: 'What an account stores',
            text: 'With an account we store what its features need: your profile, lists, progress, recent searches and uploaded images.',
          },
          {
            icon: IconCoinOff,
            title: 'Never sold, no ads',
            text: 'We do not sell your data and AniDev shows no ads.',
          },
          {
            icon: IconVideo,
            title: 'Video is not ours',
            text: 'AniDev does not host video. Episodes come from third-party providers and are delivered through our proxy.',
          },
        ],
      },
    ],
  },
  {
    id: 'what-we-store',
    icon: IconDatabase,
    title: 'What we store',
    kanji: '保管',
    blocks: [
      { type: 'h3', text: 'Without an account' },
      {
        type: 'p',
        text: 'Browsing needs no personal data. Your player settings, queue and playback positions stay in your browser. Music plays are counted anonymously for popularity. Your IP address is used only to apply rate limits, held for about a minute in the cache.',
      },
      { type: 'h3', text: 'With an account' },
      {
        type: 'table',
        caption: 'Data stored for signed-in users',
        icons: [
          IconKey,
          IconDeviceDesktop,
          IconUserCircle,
          IconListCheck,
          IconMusic,
          IconSearch,
          IconUsersGroup,
          IconPhoto,
        ],
        head: ['Data', 'Why'],
        rows: [
          [
            'Email, name and sign-in credentials (the password is stored as a hash; with Google, the provider tokens)',
            'To create your account and sign you in.',
          ],
          [
            'Session records: token, expiry, IP address and user agent',
            'To keep you signed in and let a session be revoked.',
          ],
          [
            'Profile: name, last name, avatar, banner and the optional preferences you fill in (birthday, gender, favorites, viewing habits)',
            'To show your profile and personalize it.',
          ],
          [
            'Anime list, favorites, scores and watch progress',
            'To keep your list and let you resume playback on any device.',
          ],
          [
            'Playlists, likes and plays of music',
            'To build playlists and the recommendations made from your plays.',
          ],
          ['Recent searches (your 50 latest)', 'To show your search history.'],
          [
            'AniParty rooms you create or join',
            'To run the room and its member list.',
          ],
          [
            'Avatar and banner images you upload',
            'To display them on your profile.',
          ],
        ],
      },
      {
        type: 'note',
        text: 'Other people only see the public part of your profile (name, last name and avatar). Your preferences and history are visible only to you.',
      },
    ],
  },
  {
    id: 'cookies-and-storage',
    icon: IconCookie,
    title: 'Cookies and local storage',
    kanji: '記憶',
    blocks: [
      {
        type: 'p',
        text: 'We use only what the site needs to work; there are no advertising or cross-site tracking cookies.',
      },
      {
        type: 'table',
        caption: 'Cookies and browser storage',
        icons: [IconCookie, IconLanguage, IconDeviceFloppy],
        head: ['Name', 'Purpose'],
        rows: [
          [
            '`session_token`, `session_data` (cookies)',
            'Keep you signed in. Set only when you sign in.',
          ],
          [
            '`manga-language` (cookie)',
            'Remember your preferred manga chapter language.',
          ],
          [
            '`anidev:player:*` (local storage)',
            'Player preferences, your queue and playback positions on this device.',
          ],
        ],
      },
      {
        type: 'p',
        text: 'Cloudflare, which serves the site, may measure aggregate traffic with its Web Analytics; it does not use cookies for that.',
      },
    ],
  },
]
