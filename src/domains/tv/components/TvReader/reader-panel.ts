/**
 * Columns of the settings of the TV reader.
 *
 * @module domains/tv/components/TvReader/reader-panel
 * @remarks
 * What changes how a chapter is read on a screen across the room. Fit, zoom
 * and image corrections need a pointer and stay on the site.
 */
import type {
  MangaSessionControls,
  MangaSessionState,
} from '@player/services/manga-session'
import { clientText } from '@shared/i18n/translate/client'
import { option, type PanelColumn } from '@tv/player/panel-model'

type View = Pick<MangaSessionState, 'languages' | 'language' | 'reading'>
type Act = Pick<MangaSessionControls, 'setReading' | 'switchLanguage'>

export const buildReaderPanel = (
  { languages, language, reading }: View,
  controls: Act,
  nameOf: (language: string) => string
): PanelColumn[] => [
  {
    id: 'language',
    title: clientText('Language'),
    options: languages.map((code) =>
      option(code, nameOf(code), code === language, () => {
        void controls.switchLanguage(code)
      })
    ),
  },
  {
    id: 'pages',
    title: clientText('Pages'),
    options: [
      option('single', clientText('One page'), reading.mode === 'single', () =>
        controls.setReading({ mode: 'single' })
      ),
      option('double', clientText('Two pages'), reading.mode === 'double', () =>
        controls.setReading({ mode: 'double' })
      ),
      option(
        'vertical',
        clientText('Strip, larger'),
        reading.mode === 'vertical',
        () => controls.setReading({ mode: 'vertical' })
      ),
    ],
  },
  {
    id: 'direction',
    title: clientText('Direction'),
    options: [
      option(
        'rtl',
        clientText('Right to left'),
        reading.direction === 'rtl',
        () => controls.setReading({ direction: 'rtl' })
      ),
      option(
        'ltr',
        clientText('Left to right'),
        reading.direction === 'ltr',
        () => controls.setReading({ direction: 'ltr' })
      ),
    ],
  },
]
