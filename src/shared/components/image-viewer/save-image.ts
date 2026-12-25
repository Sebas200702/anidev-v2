/**
 * The download button of the viewer: saves and says what happened.
 *
 * @module shared/components/image-viewer/save-image
 */
import { toast } from '@components/toaster'
import { downloadItem } from './download'
import type { ViewerItem } from './types'

export const saveImage = async (item: ViewerItem) => {
  const id = 'image-download'
  if (await downloadItem(item)) {
    toast({ id, kind: 'success', title: 'Image saved' })
    return
  }
  toast({
    id,
    kind: 'info',
    title: 'Image opened in a new tab',
    detail: 'Save it from there',
  })
}
