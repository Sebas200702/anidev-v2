/**
 * Privacy page sections about retention, rights and contact.
 *
 * @module shared/content/privacy-use-retention
 */
import {
  IconAdjustments,
  IconBrowser,
  IconClock,
  IconPhotoSearch,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUser,
} from '@tabler/icons-react'
import type { ContentSection } from '@components/prose'
import { CONTACT_EMAIL } from './constants'

export const PRIVACY_RETENTION_SECTIONS: readonly ContentSection[] = [
  {
    id: 'retention-and-deletion',
    icon: IconTrash,
    title: 'Keeping and deleting data',
    kanji: '削除',
    blocks: [
      {
        type: 'table',
        caption: 'How long data is kept and how to remove it',
        icons: [IconUser, IconSearch, IconClock, IconPhotoSearch, IconBrowser],
        head: ['Data', 'How long', 'How to remove it'],
        rows: [
          [
            'Account data',
            'While your account exists.',
            `Write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) from the address of the account.`,
          ],
          [
            'Recent searches',
            'Only your 50 latest are kept.',
            'Removed with your account.',
          ],
          [
            'Your IP address for rate limits',
            'About a minute, in the cache.',
            'Nothing to do; it is only used to apply rate limits.',
          ],
          [
            'Image-search fingerprints (if you leave the contributor on)',
            'Kept in the search index once verified; discarded if rejected.',
            'Turn off Help improve image search in Settings → Privacy.',
          ],
          [
            'Player settings, queue, positions and cookies in your browser',
            'Until you clear them.',
            'Clear the site data in your browser settings.',
          ],
        ],
      },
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
    icon: IconAdjustments,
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
    icon: IconRefresh,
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
