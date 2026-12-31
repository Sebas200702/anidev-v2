/**
 * TouchTopBar — way out, title and secondary actions, at the top edge.
 *
 * @module domains/player/components/TouchControls/TouchTopBar
 */
import { clientText } from '@shared/i18n/translate/client'
import { SettingsGear } from '@player/components/ControlBar'
import { FullscreenQueueButton } from '@player/components/EpisodeFullscreenBar/FullscreenQueueButton'
import { IconArrowsMinimize, IconVolumeOff } from '@tabler/icons-react'
import { TOUCH_BUTTON, TOUCH_ICON } from './styles'
import type { TouchControlsProps } from './types'

type Props = Pick<
  TouchControlsProps,
  | 'title'
  | 'actions'
  | 'isMuted'
  | 'onToggleMute'
  | 'isQueueOpen'
  | 'onQueue'
  | 'onExit'
>

export function TouchTopBar(props: Readonly<Props>) {
  return (
    <>
      <button
        type="button"
        aria-label={clientText('Exit fullscreen')}
        className={TOUCH_BUTTON}
        onClick={props.onExit}
      >
        <IconArrowsMinimize {...TOUCH_ICON} />
      </button>
      <p className="font-label min-w-0 flex-1 truncate px-1 text-xs tracking-[0.14em] text-neutral-50 uppercase">
        {props.title}
      </p>
      {props.isMuted && props.onToggleMute ? (
        <button
          type="button"
          aria-label={clientText('Unmute')}
          className={TOUCH_BUTTON}
          onClick={props.onToggleMute}
        >
          <IconVolumeOff {...TOUCH_ICON} />
        </button>
      ) : null}
      {props.actions}
      {props.onQueue ? (
        <FullscreenQueueButton
          isOpen={props.isQueueOpen === true}
          className={TOUCH_BUTTON}
          onClick={props.onQueue}
        />
      ) : null}
      <SettingsGear className="text-neutral-50" />
    </>
  )
}
