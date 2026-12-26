/**
 * Marks the "On this page" link of the section being read.
 *
 * @module shared/components/design-system/spy
 */

/**
 * Follows the sections the rail links to and marks the topmost one in view.
 *
 * @returns Removes the observer.
 */
export const spyRail = (): (() => void) | undefined => {
  const rail = document.querySelector('[data-ds-rail]')
  if (!rail) return undefined
  const links = [...rail.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
  const sections = links.flatMap(
    (link) => document.getElementById(link.hash.slice(1)) ?? []
  )
  const visible = new Set<Element>()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target)
        else visible.delete(target)
      }
      const first = sections.find((section) => visible.has(section))
      if (!first) return
      for (const link of links) {
        if (link.hash === `#${first.id}`) {
          link.setAttribute('aria-current', 'location')
        } else link.removeAttribute('aria-current')
      }
    },
    { rootMargin: '-96px 0px -55% 0px' }
  )
  for (const section of sections) observer.observe(section)
  return () => observer.disconnect()
}
