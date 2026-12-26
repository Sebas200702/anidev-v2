/**
 * Binds the rail behaviour once per page, whichever component imports it.
 *
 * @module shared/components/shelf-rail/client
 */
import { initShelfRails } from './script'

let dispose = initShelfRails()
document.addEventListener('astro:page-load', () => {
  dispose()
  dispose = initShelfRails()
})
