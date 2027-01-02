/**
 * Server selector view for chapters backed by two or more providers.
 *
 * @module domains/player/components/SettingsAside/trees/manga-server-view
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconServer } from '@tabler/icons-react'
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import type { MangaSettingsInput } from './manga-types'
import { OptionGroup } from './OptionGroup'

type Props = Readonly<{ input: MangaSettingsInput }>

/** Available servers for the current chapter, kept opaque (`Server 1`, …). */
export function MangaServerView({ input }: Props) {
  const providers = input.providers ?? []
  return (
    <OptionGroup
      title={clientText('Server')}
      icon={IconServer}
      note={
        input.serverNotice ??
        clientText(
          'Change it only if the chapter does not load. We normally pick the best one for you.'
        )
      }
    >
      {providers.map((id, index) => (
        <SettingsOption
          key={id}
          label={clientText('Server {number}', { number: index + 1 })}
          isChosen={id === input.provider}
          onPick={() => input.onProvider?.(id)}
        />
      ))}
    </OptionGroup>
  )
}
