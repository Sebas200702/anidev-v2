/**
 * Appends the items of a fetched page to the lists on screen.
 *
 * @module shared/components/list-feed/merge
 */

/** Children of `source` go into `list`; a split group is joined. */
export const mergeItems = (list: Element, source: Element): void => {
  for (const child of [...source.children]) {
    const last = list.lastElementChild
    const group = child.getAttribute('data-feed-group')
    const target =
      group && last?.getAttribute('data-feed-group') === group
        ? last.querySelector('[data-feed-items]')
        : null
    const items = child.querySelector('[data-feed-items]')
    if (target && items) target.append(...items.children)
    else list.append(child)
  }
}
