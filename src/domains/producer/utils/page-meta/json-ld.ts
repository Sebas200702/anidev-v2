/**
 * JSON-LD graphs of the studio and magazine pages and their tabs.
 *
 * @module domains/producer/utils/page-meta/json-ld
 */
import type { MagazinePage } from '@producer/services/producer-magazine'
import type { StudioPage } from '@producer/services/producer-studio'
import {
  buildEntityBreadcrumb,
  buildJsonLdGraph,
  buildOrganizationJsonLd,
} from '@seo/utils/json-ld'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import { buildEntityHref } from '@utils/entity-route'
import { buildMagazineDescription, buildStudioDescription } from './util'

/** Input of {@link buildStudioPageJsonLd} / {@link buildMagazinePageJsonLd}. */
export interface ProducerPageJsonLdInput<T> {
  baseUrl: string
  page: T
  tab: string
}

/** `Organization` + `BreadcrumbList` of a studio page or tab. */
export const buildStudioPageJsonLd = ({
  baseUrl,
  page,
  tab,
}: ProducerPageJsonLdInput<StudioPage>) => {
  const target = {
    section: 'studio' as const,
    malId: page.malId,
    slug: page.slug,
  }
  const path = buildEntityHref(target)
  const tabLabel = tab === 'overview' ? undefined : getOgTabLabel('studio', tab)
  const organization = buildOrganizationJsonLd({
    baseUrl,
    url: path,
    name: page.name,
    alternateNames: [...page.aliases, page.nameNative ?? ''].filter(Boolean),
    description: buildStudioDescription(page),
    logoPath: page.logoUrl,
    foundingDate: page.established,
  })
  const { founder, parent } = page.facts
  return buildJsonLdGraph([
    {
      ...organization,
      ...(page.headquarters && { location: page.headquarters }),
      ...(founder && {
        founder: founder.map((name) => ({ '@type': 'Person', name })),
      }),
      ...(parent && {
        parentOrganization: { '@type': 'Organization', name: parent[0] },
      }),
    },
    buildEntityBreadcrumb({
      baseUrl,
      section: 'studio',
      entity: { name: page.name, path },
      tab: tabLabel
        ? { name: tabLabel, path: buildEntityHref(target, tab) }
        : undefined,
    }),
  ])
}

/** `Organization` + `BreadcrumbList` of a magazine page or tab. */
export const buildMagazinePageJsonLd = ({
  baseUrl,
  page,
  tab,
}: ProducerPageJsonLdInput<MagazinePage>) => {
  const target = {
    section: 'magazine' as const,
    malId: page.malId,
    slug: page.slug,
  }
  const path = buildEntityHref(target)
  const tabLabel =
    tab === 'overview' ? undefined : getOgTabLabel('magazine', tab)
  return buildJsonLdGraph([
    buildOrganizationJsonLd({
      baseUrl,
      url: path,
      name: page.name,
      alternateNames: page.nativeName ? [page.nativeName] : [],
      description: buildMagazineDescription(page),
      logoPath: page.isAmbiguous ? null : page.logoUrl,
      foundingDate: page.isAmbiguous ? null : page.established,
    }),
    buildEntityBreadcrumb({
      baseUrl,
      section: 'magazine',
      entity: { name: page.name, path },
      tab: tabLabel
        ? { name: tabLabel, path: buildEntityHref(target, tab) }
        : undefined,
    }),
  ])
}
