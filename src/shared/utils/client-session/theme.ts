/**
 * Theme stylesheet injection and scheme-aware title logo swapping.
 *
 * @module shared/utils/client-session/theme
 */
import type { ClientShellAppearance, ClientThemeMode } from './types'

const THEME_STYLE_ID = 'user-theme'

const isLightScheme = (themeMode: ClientThemeMode | undefined): boolean => {
  if (themeMode === 'light') return true
  if (themeMode === 'hour') {
    // Same window as the settings boot script's `data-daytime`.
    const hour = new Date().getHours()
    return hour >= 7 && hour < 20
  }
  if (themeMode === 'system') {
    return Boolean(
      typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: light)').matches
    )
  }
  return false
}

/** Applies or removes `#user-theme` and `dataset.themeMode` on the target document. */
export const applyThemeToDocument = (
  doc: Document,
  appearance: ClientShellAppearance | null
): void => {
  const existing = doc.getElementById(THEME_STYLE_ID)
  if (!appearance?.themeCss) {
    existing?.remove()
  } else if (existing) {
    if (existing.textContent !== appearance.themeCss) {
      existing.textContent = appearance.themeCss
    }
  } else {
    const style = doc.createElement('style')
    style.id = THEME_STYLE_ID
    style.textContent = appearance.themeCss
    doc.head.append(style)
  }

  if (appearance?.themeMode) {
    doc.documentElement.dataset.themeMode = appearance.themeMode
  } else {
    delete doc.documentElement.dataset.themeMode
  }
}

/**
 * Swaps `[data-title-logo]` images between light and dark variants based on
 * the effective colour scheme.
 */
export const applyTitleLogos = (
  root: Document | Element,
  themeMode: ClientThemeMode | undefined
): void => {
  const light = isLightScheme(themeMode)
  const logos = root.querySelectorAll<HTMLImageElement>('[data-title-logo]')
  for (const img of logos) {
    const nextSrc = light ? img.dataset.lightSrc : img.dataset.darkSrc
    if (nextSrc && img.getAttribute('src') !== nextSrc) {
      img.src = nextSrc
    }
    const nextSrcset = light ? img.dataset.lightSrcset : img.dataset.darkSrcset
    if (nextSrcset && img.getAttribute('srcset') !== nextSrcset) {
      img.srcset = nextSrcset
    }
  }
}
