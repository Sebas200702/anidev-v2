/**
 * Shared Astro components reused across feature domains.
 *
 * @module shared/components
 * @remarks
 * Barrel for presentation components that are not tied to a single domain (anime, auth, etc.).
 * Import from `@shared/components` to avoid deep paths.
 *
 * Everything here is server-rendered (zero client JS) except {@link Toolbar},
 * which is a React island and needs a `client:*` directive at its usage site.
 *
 * @see {@link module:shared/components/picture} — responsive image component
 * @see {@link module:shared/components/button} — the five button variants
 */

export { default as Button } from './button/button.astro'
export type { ButtonProps, ButtonVariant } from './button/types'
export { default as DesignSystem } from './design-system/design-system.astro'
export { default as Footer } from './footer/footer.astro'
export { default as GenreTag } from './genre-tag/genre-tag.astro'
export type { GenreTagProps } from './genre-tag/types'
export { default as Header } from './header/header.astro'
export { default as ImageViewer } from './image-viewer/image-viewer.astro'
export type { ImageViewerProps } from './image-viewer/types'
export { default as Isotipo } from './logos/isotipo.astro'
export { default as LoadingBar } from './loading-bar/loading-bar.astro'
export type { LoadingBarProps } from './loading-bar/types'
export { default as MediaPlaceholder } from './media-placeholder/media-placeholder.astro'
export type { MediaPlaceholderProps } from './media-placeholder/types'
export { default as Modal } from './modal/modal.astro'
export type { ModalPlacement, ModalProps } from './modal/types'
export { default as NavigationProgress } from './navigation-progress/navigation-progress.astro'
export { default as NoResultsIllustration } from './no-results-illustration/no-results-illustration.astro'
export { default as Overlay } from './overlay/overlay.astro'
export type { OverlayProps, OverlayDirection } from './overlay/types'
export { default as Picture } from './picture/picture.astro'
export type { PictureProps } from './picture/types'
export { default as QuickSearch } from './quick-search/quick-search.astro'
export { default as SectionHeading } from './section-heading/section-heading.astro'
export type { SectionHeadingProps } from './section-heading/types'
export { default as ShareButton } from './share-button/share-button.astro'
export type { ShareButtonProps } from './share-button/types'
export { default as ServiceUnavailable } from './service-unavailable/service-unavailable.astro'
export { default as ShelfRail } from './shelf-rail/shelf-rail.astro'
export type { ShelfRailProps } from './shelf-rail/types'
export { default as RichText } from './rich-text/rich-text.astro'
export { default as StatusChip } from './status-chip/status-chip.astro'
export type { StatusChipProps } from './status-chip/types'
export { BottomNav } from './bottom-nav'
export { NavIcon } from './nav-icon'
export type { NavIconName } from './nav-icon'
export { ScrollTop } from './scroll-top'
