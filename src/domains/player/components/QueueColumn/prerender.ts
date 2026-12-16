/**
 * Hand-over from the page's static queue markup to the live one.
 *
 * @module domains/player/components/QueueColumn/prerender
 * @remarks The page renders `QueueColumnView` / `QueuePeekView` without
 * client JS inside `[data-queue-prerender]` / `[data-queue-peek-static]`
 * wrappers; the shell's live components remove them once they have rows.
 */

/** Wrapper of the page's static queue column. */
export const PRERENDER_SELECTOR = '[data-queue-prerender]'

/** Removes the static wrappers matching `selector` under `root`. */
export const removeQueuePrerender = (
  root: ParentNode,
  selector: string = PRERENDER_SELECTOR
): void => {
  for (const node of root.querySelectorAll(selector)) node.remove()
}
