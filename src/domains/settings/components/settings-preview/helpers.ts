/**
 * Small helpers the preview drawings share.
 *
 * @module domains/settings/components/settings-preview/helpers
 */

/** Finds a part of the preview by the name after `data-preview-`. */
export type Find = <T extends Element = HTMLElement>(name: string) => T | null

export const setText = (element: Element | null, text: string) => {
  if (element) element.textContent = text
}
