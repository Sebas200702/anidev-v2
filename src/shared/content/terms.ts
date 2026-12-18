/**
 * Content of the Terms page.
 *
 * @module shared/content/terms
 */
import type { ContentSection } from '@components/prose'
import {
  IconAlertTriangle,
  IconBrandOpenSource,
  IconGavel,
  IconGiftOff,
  IconLink,
  IconListDetails,
  IconRefresh,
  IconRocket,
  IconShieldCheck,
  IconTrash,
  IconUser,
  IconUserCheck,
} from '@tabler/icons-react'
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from './constants'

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
  {
    id: 'accounts',
    icon: IconUser,
    title: 'Accounts',
    kanji: '口座',
    blocks: [
      {
        type: 'list',
        icons: [IconUserCheck, IconShieldCheck, IconTrash],
        items: [
          'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.',
          'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.',
          'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.',
        ],
      },
    ],
  },
  {
    id: 'third-party-content',
    icon: IconLink,
    title: 'Third-party content',
    kanji: '外部',
    blocks: [
      {
        type: 'p',
        text: 'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.',
      },
      {
        type: 'p',
        text: 'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.',
      },
      {
        type: 'p',
        text: `If you own rights to something linked from AniDev and want it removed, write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) with the page and what you want removed.`,
      },
    ],
  },
  {
    id: 'availability-and-liability',
    icon: IconAlertTriangle,
    title: 'Availability and liability',
    kanji: '責任',
    blocks: [
      {
        type: 'p',
        text: 'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.',
      },
    ],
  },
  {
    id: 'open-source',
    icon: IconBrandOpenSource,
    title: 'Open source',
    kanji: '公開',
    blocks: [
      {
        type: 'p',
        text: `The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`,
      },
    ],
  },
  {
    id: 'changes',
    icon: IconRefresh,
    title: 'Changes',
    kanji: '更新',
    blocks: [
      {
        type: 'p',
        text: 'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).',
      },
    ],
  },
]
