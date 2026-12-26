/**
 * The pixel scenes, by name.
 *
 * @module shared/components/pixel-scene/constants
 * @remarks Each file is an inline SVG fragment whose paths carry the `c-*`
 * colour classes of `styles/pixel-art.css`.
 */
import about from './art/about.svg?raw'
import animeLanding from './art/anime-landing.svg?raw'
import booth from './art/booth.svg?raw'
import contact from './art/contact.svg?raw'
import designSystem from './art/design-system.svg?raw'
import disks from './art/disks.svg?raw'
import docs from './art/docs.svg?raw'
import expect from './art/expect.svg?raw'
import faq from './art/faq.svg?raw'
import help from './art/help.svg?raw'
import keys from './art/keys.svg?raw'
import mangaLanding from './art/manga-landing.svg?raw'
import musicLanding from './art/music-landing.svg?raw'
import noResults from './art/no-results.svg?raw'
import notFound from './art/not-found.svg?raw'
import passport from './art/passport.svg?raw'
import privacy from './art/privacy.svg?raw'
import search from './art/search.svg?raw'
import seasonFall from './art/season-fall.svg?raw'
import seasonSpring from './art/season-spring.svg?raw'
import seasonSummer from './art/season-summer.svg?raw'
import seasonWinter from './art/season-winter.svg?raw'
import showcase from './art/showcase.svg?raw'
import sofa from './art/sofa.svg?raw'
import stepCreate from './art/step-create.svg?raw'
import stepPlay from './art/step-play.svg?raw'
import stepShare from './art/step-share.svg?raw'
import terms from './art/terms.svg?raw'
import tickets from './art/tickets.svg?raw'
import trophy from './art/trophy.svg?raw'
import wallcal from './art/wallcal.svg?raw'

export const PIXEL_SCENES = {
  about,
  'anime-landing': animeLanding,
  booth,
  contact,
  'design-system': designSystem,
  disks,
  docs,
  expect,
  faq,
  help,
  keys,
  'manga-landing': mangaLanding,
  'music-landing': musicLanding,
  'no-results': noResults,
  'not-found': notFound,
  passport,
  privacy,
  search,
  'season-fall': seasonFall,
  'season-spring': seasonSpring,
  'season-summer': seasonSummer,
  'season-winter': seasonWinter,
  showcase,
  sofa,
  'step-create': stepCreate,
  'step-play': stepPlay,
  'step-share': stepShare,
  terms,
  tickets,
  trophy,
  wallcal,
} as const
