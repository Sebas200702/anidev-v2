/**
 * Content of the Terms page.
 *
 * @module shared/content/terms
 */
import type { ContentSection } from '@components/prose'
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from './constants'

export const TERMS_SECTIONS: readonly ContentSection[] = [
  {
    id: 'using-the-service',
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
    title: 'Accounts',
    kanji: '口座',
    blocks: [
      {
        type: 'list',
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
