/**
 * What the {@link ImageViewer} says to screen readers, in the page language.
 *
 * @module shared/components/image-viewer/announcements
 */
import { clientText } from '@shared/i18n/translate/client'
import { VIEWER_MESSAGES } from './constants'
import { formatZoom } from './helpers'

export const loadFailed = () => clientText(VIEWER_MESSAGES.error)

export const imageShown = (title: string, index: number, total: number) =>
  clientText('{title}, image {position} of {total}', {
    title,
    position: index + 1,
    total,
  })

export const zoomChanged = (zoom: number) =>
  clientText('Zoom {level}', { level: formatZoom(zoom) })
