/**
 * The width preset a phone starts on.
 *
 * @module shared/components/showcase/phone-width
 */

/**
 * Marks "Mobile" as the current width on a phone when the URL names none: the
 * stage is already that narrow, whatever the server assumed.
 */
export const markPhoneWidth = () => {
  const widths = document.querySelector('[data-stage-widths]')
  const isChosen = new URLSearchParams(location.search).has('width')
  if (!widths || isChosen || !matchMedia('(max-width: 767px)').matches) return
  for (const link of widths.querySelectorAll('[data-width]')) {
    if (link.getAttribute('data-width') === 'mobile') {
      link.setAttribute('aria-current', 'true')
    } else link.removeAttribute('aria-current')
  }
}
