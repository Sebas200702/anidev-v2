/**
 * The one toast queue of the page.
 *
 * @module shared/components/toaster/instance
 */
import { createToastStore } from './store'

export const toastStore = createToastStore()
