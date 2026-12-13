/**
 * SectionBody — picks the content of the section on screen.
 *
 * @module domains/player/components/PrefsPanel/SectionBody
 */
import type { PrefsSectionId } from '@player/utils/prefs-sections'
import { PlaybackSection, type PrefsSectionProps } from './PlaybackSection'
import {
  ImageSection,
  type ImageSectionProps,
  ShortcutsSection,
  SubtitlesSection,
} from './OtherSections'
import { ReaderSection, type ReaderSectionProps } from './ReaderSection'

/** Everything the five sections read and call. */
export interface SectionBodyProps {
  section: PrefsSectionId
  prefsProps: PrefsSectionProps
  image: ImageSectionProps
  reader: ReaderSectionProps
}

/** Renders the section named by `section`. */
export function SectionBody({
  section,
  prefsProps,
  image,
  reader,
}: Readonly<SectionBodyProps>) {
  switch (section) {
    case 'playback':
      return <PlaybackSection {...prefsProps} />
    case 'subtitles':
      return <SubtitlesSection {...prefsProps} />
    case 'image':
      return <ImageSection {...image} />
    case 'shortcuts':
      return <ShortcutsSection />
    case 'reader':
      return <ReaderSection {...reader} />
  }
}
