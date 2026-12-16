/**
 * Icons of the docs: one per endpoint domain and one per convention topic.
 *
 * @module shared/components/api-docs/doc-icons
 * @remarks Tabler icons already in the repo; a domain without an entry gets {@link FALLBACK_ICON}.
 */
import {
  IconAlertTriangle,
  IconBook2,
  IconBraces,
  IconCode,
  IconDatabase,
  IconDeviceTv,
  IconGauge,
  IconHeartbeat,
  IconMusic,
  IconSearch,
  IconUsers,
  IconWorld,
} from '@tabler/icons-react'
import type { TablerIcon } from '@tabler/icons-react'

export const FALLBACK_ICON: TablerIcon = IconCode

/** Sidebar and section icon per endpoint group. */
export const GROUP_ICONS: Readonly<Record<string, TablerIcon>> = {
  Anime: IconDeviceTv,
  Search: IconSearch,
  Manga: IconBook2,
  Music: IconMusic,
  People: IconUsers,
  Health: IconHeartbeat,
}

/** Icon per convention card of the intro. */
export const TOPIC_ICONS = {
  baseUrl: IconWorld,
  envelope: IconBraces,
  errors: IconAlertTriangle,
  limits: IconGauge,
  caching: IconDatabase,
} as const

/** Icon of an endpoint group, with a fallback for unknown ones. */
export const groupIcon = (name: string): TablerIcon =>
  GROUP_ICONS[name] ?? FALLBACK_ICON
