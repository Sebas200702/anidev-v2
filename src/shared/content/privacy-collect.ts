/**
 * Privacy page sections about what is collected and stored.
 *
 * @module shared/content/privacy-collect
 */
import type { ContentSection } from '@components/prose'
import {
  IconCoinOff,
  IconDatabase,
  IconListDetails,
  IconUserOff,
  IconVideo,
} from '@tabler/icons-react'
import { PRIVACY_IMAGE_SEARCH_SECTION } from './privacy-image-search'
import { PRIVACY_SERVICE_SECTIONS } from './privacy-collect-services'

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
  ...PRIVACY_SERVICE_SECTIONS,
  PRIVACY_IMAGE_SEARCH_SECTION,
]
