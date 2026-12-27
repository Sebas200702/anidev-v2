/**
 * The component registry: every owner's showcase entries, in registry order.
 *
 * @module pages/_showcase-entries
 * @remarks
 * Composed here because `src/shared/` cannot import from the domains. The
 * `_` prefix keeps the file out of the router.
 */
import { animeShowcaseEntries } from '@anime/showcase'
import { authShowcaseEntries } from '@auth/showcase'
import { sharedShowcaseEntries } from '@components/showcase'
import { mangaShowcaseEntries } from '@manga/showcase'
import { musicShowcaseEntries } from '@music/showcase'
import { newsShowcaseEntries } from '@news/showcase'
import { partyShowcaseEntries } from '@party/showcase'
import { peopleShowcaseEntries } from '@people/showcase'
import { playerShowcaseEntries } from '@player/showcase'
import { producerShowcaseEntries } from '@producer/showcase'
import { searchShowcaseEntries } from '@search/showcase'
import { settingsShowcaseEntries } from '@settings/showcase'
import { userShowcaseEntries } from '@user/showcase'

export const showcaseEntries = [
  ...sharedShowcaseEntries,
  ...animeShowcaseEntries,
  ...mangaShowcaseEntries,
  ...musicShowcaseEntries,
  ...newsShowcaseEntries,
  ...partyShowcaseEntries,
  ...peopleShowcaseEntries,
  ...playerShowcaseEntries,
  ...producerShowcaseEntries,
  ...searchShowcaseEntries,
  ...settingsShowcaseEntries,
  ...userShowcaseEntries,
  ...authShowcaseEntries,
]
