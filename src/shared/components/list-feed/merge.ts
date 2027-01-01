/**
 * Appends the items of a fetched page to the lists on screen.
 *
 * @module shared/components/list-feed/merge
 */

/** Children of `source` go into `list`; a split group is joined. */
export const mergeItems = (list: Element, source: Element): void => {
  // A copy on purpose: appending moves a child out of the live collection.
  for (const child of Array.from(source.children)) {
    const last = list.lastElementChild as HTMLElement | null
    const group = (child as HTMLElement).dataset.feedGroup
    const target =
      group && last?.dataset.feedGroup === group
        ? last.querySelector('[data-feed-items]')
        : null
    const items = child.querySelector('[data-feed-items]')
    if (target && items) target.append(...items.children)
    else list.append(child)
  }
}
