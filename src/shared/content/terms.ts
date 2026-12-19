/**
 * Content of the Terms page.
 *
 * @module shared/content/terms
 */
import type { ContentSection } from '@components/prose'
import {
  IconBrandOpenSource,
  IconGavel,
  IconGiftOff,
  IconLink,
  IconListDetails,
  IconRocket,
  IconShieldCheck,
  IconUserCheck,
} from '@tabler/icons-react'
import { TERMS_RULE_SECTIONS } from './terms-rules'

export const TERMS_SECTIONS: readonly ContentSection[] = [
  {
    id: 'summary',
    icon: IconListDetails,
    title: 'At a glance',
    kanji: '要約',
    blocks: [
      {
        type: 'summary',
        items: [
          {
            icon: IconGiftOff,
            title: 'Free, as is',
            text: 'AniDev is a free catalog and player for anime, manga and music, offered as is.',
          },
          {
            icon: IconShieldCheck,
            title: 'Use it in good faith',
            text: 'Do not break it, overload it or scrape it beyond the documented [API](/docs) and its rate limits.',
          },
          {
            icon: IconUserCheck,
            title: 'Accounts are personal',
            text: 'An account is optional. Keep your password safe and your content respectful; you can ask to delete it any time.',
          },
          {
            icon: IconLink,
            title: 'Content is third-party',
            text: 'AniDev does not host video. Episodes and catalog data belong to their providers and owners.',
          },
          {
            icon: IconGavel,
            title: 'No warranties',
            text: 'Made by volunteers, it can be slow or go offline, and the authors are not liable to the extent the law allows.',
          },
          {
            icon: IconBrandOpenSource,
            title: 'Open source',
            text: 'The code is public and governed by the license in its repository, not by these terms.',
          },
        ],
      },
    ],
  },
  {
    id: 'using-the-service',
    icon: IconRocket,
    title: 'Using AniDev',
    kanji: '利用',
    blocks: [
      {
        type: 'p',
        text: 'By using AniDev you agree to these terms. If you do not agree, please do not use the site. AniDev is a free catalog and player for anime, manga and music, offered as is.',
      },
      {
        type: 'p',
        text: 'Use it for yourself and in good faith: do not break the site, overload it, scrape it beyond the documented [API](/docs) and its [rate limits](/docs#rate-limits), probe it for weaknesses without asking, or use it to harm others.',
      },
    ],
  },
  ...TERMS_RULE_SECTIONS,
]
