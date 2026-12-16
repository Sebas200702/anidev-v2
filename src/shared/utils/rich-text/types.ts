/**
 * AST of the rich-text subset (paragraphs, bold, italic, links).
 *
 * @module shared/utils/rich-text/types
 * @remarks
 * The tree holds plain strings only: a renderer escapes them by printing them
 * as text, so no node can carry markup.
 */

/** A run of text with its marks. */
export interface RichTextNode {
  type: 'text'
  value: string
  bold?: true
  italic?: true
}

/** A line break inside a paragraph. */
export interface RichBreakNode {
  type: 'break'
}

/** A link with a vetted `http(s)` or same-site `href`. */
export interface RichLinkNode {
  type: 'link'
  /** Normalized absolute `http(s)` URL, or a `/path` when `internal`. */
  href: string
  /** `true` for a link to an AniDev page (same tab, no `rel`). */
  internal: boolean
  children: RichTextNode[]
}

/** Inline content of a paragraph. */
export type RichInline = RichTextNode | RichBreakNode | RichLinkNode

/** One paragraph. */
export interface RichBlock {
  type: 'paragraph'
  children: RichInline[]
}

/** Catalog site a link points at (see {@link module:shared/utils/rich-text/registry}). */
export type LinkProvider =
  | 'anilist'
  | 'mal'
  | 'kitsu'
  | 'ann'
  | 'tmdb'
  | 'tvdb'
  | 'animethemes'
  | 'anidb'

/** Entity kind a catalog link points at. */
export type LinkKind = 'anime' | 'manga' | 'character' | 'staff'

/** A link to an entity of an external catalog. */
export interface EntityLinkRef {
  provider: LinkProvider
  kind: LinkKind
  /** Numeric catalog id, or the lowercase slug for slug-keyed sites. */
  id: number | string
}

/** Resolved internal hrefs by {@link linkRefKey}. */
export type ResolvedLinks = Readonly<Record<string, string>>
