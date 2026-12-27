/**
 * Privacy page section about image search and its contributor.
 *
 * @module shared/content/privacy-image-search
 */
import type { ContentSection } from '@components/prose'
import { IconPhotoSearch } from '@tabler/icons-react'

export const PRIVACY_IMAGE_SEARCH_SECTION: ContentSection = {
  id: 'image-search',
  icon: IconPhotoSearch,
  title: 'Image search',
  kanji: '貢献',
  blocks: [
    { type: 'h3', text: 'Searching by image' },
    {
      type: 'p',
      text: 'When you search by image, we may send that image to third-party AI services that identify the anime. Some of them may use it to improve their models.',
    },
    { type: 'h3', text: 'Help improve image search' },
    {
      type: 'p',
      text: 'While you watch an episode, your browser computes perceptual fingerprints (short numeric hashes) of a few video frames per second and sends them to AniDev together with the episode and the timestamps, so image search can learn which scene is where. We send no images and no account data; your IP address is only used hashed, to apply abuse limits. Fingerprints accepted after verification are kept as part of the search index; rejected ones are discarded. It is on by default and works with or without an account. Turn it off any time with **Help improve image search** in Settings → Privacy.',
    },
  ],
}
