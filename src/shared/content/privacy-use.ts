/**
 * Privacy page sections about sharing, retention and contact.
 *
 * @module shared/content/privacy-use
 */
import {
  IconBrandGoogle,
  IconBrandYoutube,
  IconBug,
  IconCloud,
  IconFileImport,
  IconPhotoSearch,
  IconServer,
  IconShare3,
  IconSparkles,
  IconVideo,
} from '@tabler/icons-react'
import type { ContentSection } from '@components/prose'
import { PRIVACY_RETENTION_SECTIONS } from './privacy-use-retention'

export const PRIVACY_USE_SECTIONS: readonly ContentSection[] = [
  {
    id: 'sharing',
    icon: IconShare3,
    title: 'Who else is involved',
    kanji: '共有',
    blocks: [
      {
        type: 'p',
        text: 'We do not sell or rent your data. These parties take part in running the service:',
      },
      {
        type: 'table',
        caption: 'Third parties involved in running AniDev',
        icons: [
          IconCloud,
          IconServer,
          IconBrandGoogle,
          IconFileImport,
          IconVideo,
          IconBrandYoutube,
          IconBug,
          IconSparkles,
          IconPhotoSearch,
        ],
        head: ['Who', 'What they see', 'Learn more'],
        rows: [
          [
            '**Cloudflare**',
            'It sits in front of the site as a CDN and proxy, so it sees the requests that reach us.',
            '[Privacy policy](https://www.cloudflare.com/privacypolicy/)',
          ],
          [
            '**Our hosting**',
            'A server we operate; the database, cache and uploaded images live there.',
            'Operated by us',
          ],
          [
            '**Google**, only if you choose Google sign-in',
            'We receive your email, name and picture.',
            '[Privacy policy](https://policies.google.com/privacy)',
          ],
          [
            '**MyAnimeList and AniList**, only when you import a list',
            'We send the public username you typed.',
            '[MyAnimeList](https://myanimelist.net/about/privacy_policy), [AniList](https://anilist.co/terms)',
          ],
          [
            '**Episode providers**',
            'They never see you: episode streams, subtitles and keys are fetched by our server and delivered through AniDev, so they only see our server.',
            'Not applicable',
          ],
          [
            '**AnimeThemes and YouTube**',
            'Your browser connects to them directly when you play theme songs and videos (AnimeThemes) or watch trailers and see their thumbnails (YouTube). They see your IP address and handle it under their own policies.',
            '[AnimeThemes](https://animethemes.moe), [YouTube](https://policies.google.com/privacy)',
          ],
          [
            '**Error monitoring**',
            'Technical error reports go to a self-hosted tracker we operate when it is enabled; credentials are removed from them.',
            'Operated by us',
          ],
          [
            '**AI services**, only when you search by image',
            'The image you submit, re-encoded without its metadata, sent to vision model providers, for example Google, Groq or Cloudflare. Some of them may use it to improve their models.',
            '[Google](https://policies.google.com/privacy), [Groq](https://groq.com/privacy-policy), [Cloudflare](https://www.cloudflare.com/privacypolicy/)',
          ],
          [
            '**trace.moe and AnimeTrace**, only when you search by image',
            'The image you upload, re-encoded without its metadata, or the image link you paste.',
            '[trace.moe](https://trace.moe/about), [AnimeTrace](https://www.animetrace.com)',
          ],
        ],
      },
    ],
  },
  ...PRIVACY_RETENTION_SECTIONS,
]
