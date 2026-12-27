/**
 * Glyphs of the rows about people, artists, characters and companies.
 *
 * @module shared/components/entity-page/info-icons
 * @remarks
 * Matched by substring ahead of the general ones, first hit wins, so the order
 * matters: `dislikes` before `likes`; `agency`, `language` and `staff page`
 * before `age`.
 */
import {
  IconAddressBook,
  IconBriefcase,
  IconBuildingSkyscraper,
  IconCalendarEvent,
  IconCategory,
  IconEye,
  IconFlag,
  IconGrave2,
  IconHourglass,
  IconKey,
  IconLanguage,
  IconMapPin,
  IconMoodSmile,
  IconNews,
  IconPaw,
  IconPencil,
  IconPiano,
  IconSchool,
  IconScissors,
  IconSitemap,
  IconThumbDown,
  IconThumbUp,
  IconUserPlus,
  IconUsersGroup,
  IconVinyl,
  IconWorld,
  type TablerIcon,
} from '@tabler/icons-react'

export const ENTITY_FACT_ICONS: ReadonlyArray<readonly [string, TablerIcon]> = [
  ['occupation', IconBriefcase],
  ['agency', IconBuildingSkyscraper],
  ['education', IconSchool],
  ['genres', IconCategory],
  ['instruments', IconPiano],
  ['label', IconVinyl],
  ['country', IconWorld],
  ['hair color', IconScissors],
  ['eye color', IconEye],
  ['species', IconPaw],
  ['affiliation', IconUsersGroup],
  ['dislikes', IconThumbDown],
  ['likes', IconThumbUp],
  ['creator', IconPencil],
  ['first appearance', IconFlag],
  ['headquarters', IconMapPin],
  ['founders', IconUserPlus],
  ['parent', IconSitemap],
  ['owner', IconKey],
  ['publisher', IconNews],
  ['died', IconGrave2],
  ['formed', IconCalendarEvent],
  ['staff page', IconAddressBook],
  ['nickname', IconMoodSmile],
  ['language', IconLanguage],
  ['age', IconHourglass],
]
