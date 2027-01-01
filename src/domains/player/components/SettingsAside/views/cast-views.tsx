/**
 * Rows and views the episode settings gain while a TV plays the episode.
 *
 * @module domains/player/components/SettingsAside/views/cast-views
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconCast, IconDeviceTv } from '@tabler/icons-react'
import { castController } from '@player/cast/controller'
import { setTvUi, useTvUi } from '@player/cast/tv-ui'
import type {
  SettingsGroupSpec,
  SettingsViewSpec,
} from '@player/components/SettingsAside/types'
import { row } from '@player/components/SettingsAside/trees/labels'
import { CastView } from './CastView'
import { TvScreenView } from './TvScreenView'

/** The TV playing the episode. */
export interface CastSettingsInput {
  /** Its name, when the browser reports one. */
  device: string | undefined
  /** It runs the AniDev receiver, so its screen can be adjusted. */
  hasTvScreen: boolean
}

function ConnectedTvScreen() {
  return <TvScreenView ui={useTvUi()} onChange={setTvUi} />
}

const nameOf = ({ device }: CastSettingsInput) =>
  device ?? clientText('your TV')

export const buildCastGroups = (
  cast: CastSettingsInput | undefined
): SettingsGroupSpec[] => {
  if (!cast) return []
  const device = row('cast', IconCast, clientText('Playing on'), nameOf(cast), {
    isActive: true,
  })
  const screen = row(
    'tv-screen',
    IconDeviceTv,
    clientText('TV screen'),
    clientText('Info, clock, accent')
  )
  return [
    {
      title: clientText('Cast'),
      rows: cast.hasTvScreen ? [device, screen] : [device],
    },
  ]
}

export const buildCastViews = (
  cast: CastSettingsInput | undefined
): Record<string, SettingsViewSpec> =>
  cast
    ? {
        cast: {
          title: clientText('Cast'),
          render: () => (
            <CastView
              device={nameOf(cast)}
              onStop={() => castController.stop()}
            />
          ),
        },
        'tv-screen': {
          title: clientText('TV screen'),
          render: () => <ConnectedTvScreen />,
        },
      }
    : {}
