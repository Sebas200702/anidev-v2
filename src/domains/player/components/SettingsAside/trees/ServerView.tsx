/**
 * The video server view: automatic unless the video does not load.
 *
 * @module domains/player/components/SettingsAside/trees/ServerView
 */
import { IconServer } from '@tabler/icons-react'
import type { LanguageMenuProps } from '@player/components/EpisodeDockBar/settings-models'
import { SettingsOption } from '@player/components/SettingsAside/pieces'
import { OptionGroup } from './OptionGroup'

/** The video servers; automatic unless the video does not load. */
export function ServerView({ props }: Readonly<{ props: LanguageMenuProps }>) {
  return (
    <OptionGroup
      title="Server"
      icon={IconServer}
      note="Change it only if the video does not load. We normally pick the best one for you."
    >
      {props.servers.length === 0 ? (
        <SettingsOption
          label="Automatic"
          hint="Only one server for this episode"
          isChosen
          onPick={() => undefined}
        />
      ) : (
        props.servers.map((server, index) => (
          <SettingsOption
            key={server.id}
            label={`Server ${index + 1}`}
            hint={
              server.isBuiltIn ? 'Subtitles built into the video' : undefined
            }
            isChosen={server.id === props.activeServerId}
            onPick={() => props.onSelectServer(server.id)}
          />
        ))
      )}
    </OptionGroup>
  )
}
