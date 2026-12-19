/**
 * Client-side gallery of the {@link ImagePicker}: fetched when it opens.
 *
 * @module domains/user/components/onboarding-profile/picker-gallery
 * @remarks
 * The ~336 options (240 avatars, 96 banners) used to be server-rendered into
 * every page that holds a picker (~580 KB of hidden HTML). They are now built
 * here from the cacheable `GET /api/profile-gallery` the first time a picker
 * opens, with the same markup and data attributes as `picker-option.astro`.
 */
import type { GalleryGroup } from '@user/mappers/profile-gallery'
import type { ProfileImageKind } from '@user/utils/profile-image'
import { toSizedMediaUrl } from '@utils/media-variant'

export const GALLERY_ENDPOINT = '/api/profile-gallery'

const HEADING = 'font-heading mb-3.5 text-base leading-snug font-semibold'
const SVG_NS = 'http://www.w3.org/2000/svg'

const GRID = {
  avatar: 'grid grid-cols-3 gap-x-2.5 gap-y-6 md:grid-cols-5 md:gap-x-4',
  banner: 'grid grid-cols-2 gap-3.5',
} as const

/** Twice the drawn width, for dense screens. */
const THUMB_WIDTH = { avatar: 192, banner: 640 } as const

const OPTION =
  'group/opt focus-visible:outline-focus flex min-w-0 cursor-pointer flex-col items-center gap-1.5 self-start rounded-md text-center focus-visible:outline-2 focus-visible:outline-offset-4'
const FRAME =
  'group-hover/opt:shadow-hard group-aria-pressed/opt:ring-brand-500 group-aria-pressed/opt:ring-offset-surface relative block transition-shadow group-aria-pressed/opt:shadow-none! group-aria-pressed/opt:ring-3 group-aria-pressed/opt:ring-offset-3'
const BADGE =
  'bg-brand-500 absolute hidden size-7 place-items-center rounded-full text-neutral-950 group-aria-pressed/opt:grid'
const NAME =
  'font-heading group-hover/opt:text-focus group-aria-pressed/opt:text-focus line-clamp-2 max-w-full text-sm leading-tight font-bold transition-colors'
const ROLE =
  'border-border-strong text-on-surface-muted font-label rounded-editorial border px-1.5 py-0.5 text-[10px] leading-none tracking-[0.14em] uppercase'

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
) => {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

const checkIcon = () => {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '3')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', 'size-4.5')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', 'M5 12l5 5l10 -10')
  svg.append(path)
  return svg
}

interface OptionInput {
  kind: ProfileImageKind
  imageKey: string
  src: string
  name: string
  from: string
  role?: string
}

const buildOption = ({
  kind,
  imageKey,
  src,
  name,
  from,
  role,
}: OptionInput) => {
  const isAvatar = kind === 'avatar'
  const button = el('button', OPTION)
  button.type = 'button'
  button.dataset.pickerOption = imageKey
  button.dataset.src = src
  button.dataset.name = name
  button.dataset.from = from
  button.setAttribute('aria-label', isAvatar ? name : `${name}, ${from}`)
  button.setAttribute('aria-pressed', 'false')

  const frame = el(
    'span',
    `${FRAME} ${isAvatar ? 'mb-1 size-24 rounded-full' : 'rounded-editorial aspect-video w-full'}`
  )
  const image = el(
    'img',
    `bg-surface-raised size-full ${
      isAvatar
        ? 'portrait-crop border-border-strong group-hover/opt:border-focus rounded-full border-2'
        : 'rounded-editorial object-cover'
    }`
  )
  image.alt = ''
  image.loading = 'lazy'
  image.decoding = 'async'
  image.src = toSizedMediaUrl(src, THUMB_WIDTH[kind])
  const badge = el(
    'span',
    `${BADGE} ${isAvatar ? 'right-0.5 bottom-0.5' : 'right-2 bottom-2'}`
  )
  badge.append(checkIcon())
  frame.append(image, badge)
  button.append(frame)
  if (isAvatar) button.append(el('span', NAME, name))
  if (role) button.append(el('span', ROLE, role))
  return button
}

/** One `<section>` per anime, in the order the endpoint returns them. */
export const renderGallery = (
  kind: ProfileImageKind,
  groups: GalleryGroup[]
): DocumentFragment => {
  const fragment = document.createDocumentFragment()
  const isAvatar = kind === 'avatar'
  for (const { title, characters, banners } of groups) {
    const options = isAvatar
      ? characters.map(({ id, name, role, imageUrl }) =>
          buildOption({
            kind,
            imageKey: `character:${id}`,
            src: imageUrl,
            name,
            from: title,
            role,
          })
        )
      : banners.map(({ animeId, variant, imageUrl }) =>
          buildOption({
            kind,
            imageKey: `anime:${animeId}:${variant}`,
            src: imageUrl,
            name: title,
            from: `Banner ${variant}`,
          })
        )
    if (options.length === 0) continue
    const grid = el('div', GRID[kind])
    grid.append(...options)
    const section = document.createElement('section')
    section.append(el('h3', HEADING, title), grid)
    fragment.append(section)
  }
  return fragment
}

/** Loads the gallery; the response is edge- and browser-cacheable. */
export const fetchGallery = async (): Promise<GalleryGroup[]> => {
  const response = await fetch(GALLERY_ENDPOINT)
  if (!response.ok) throw new Error('Gallery unavailable')
  const { data } = (await response.json()) as { data: GalleryGroup[] }
  return data
}
