/**
 * `<list-feed>`: wires each pager as it enters the page, partials included.
 *
 * @module shared/components/list-feed/element
 */
import { mountListFeed } from './controller'

export const defineListFeed = (): void => {
  if (customElements.get('list-feed')) return
  customElements.define(
    'list-feed',
    class extends HTMLElement {
      private dispose?: () => void

      connectedCallback() {
        // The element connects before its children are parsed.
        queueMicrotask(() => {
          this.dispose?.()
          if (this.isConnected) this.dispose = mountListFeed(this)
        })
      }

      disconnectedCallback() {
        this.dispose?.()
      }
    }
  )
}
