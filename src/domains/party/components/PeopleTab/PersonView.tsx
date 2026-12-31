/**
 * PersonView — one person's permissions: in the panel, or a sheet on a phone.
 *
 * @module domains/party/components/PeopleTab/PersonView
 */
import { type PartyMember, usePartySession } from '@party/session'
import { useMediaQuery } from '@hooks/use-media-query'
import { useEffect, useRef } from 'react'
import { PersonPanel } from './PersonPanel'
import { clientText } from '@shared/i18n/translate/client'

function PersonSheet({
  member,
  onBack,
}: Readonly<{ member: PartyMember; onBack: () => void }>) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    // Touching outside closes it; Escape already does by itself.
    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) dialog.close()
    }
    dialog.showModal()
    dialog.addEventListener('click', onClick)
    return () => dialog.removeEventListener('click', onClick)
  }, [])
  return (
    <dialog
      ref={ref}
      data-modal
      aria-label={clientText('Permissions of {name}', { name: member.name })}
      onClose={onBack}
      className="backdrop:bg-scrim/80 mx-0 mt-auto mb-0 w-full max-w-none bg-transparent p-0 text-inherit"
    >
      <div className="bg-surface-raised border-border-strong flex max-h-[85dvh] flex-col border-t-2 px-4 pt-2.5 pb-5">
        <span
          aria-hidden="true"
          className="mx-auto mb-1.5 h-[3px] w-8 shrink-0 bg-neutral-500"
        />
        <PersonPanel member={member} onBack={onBack} />
      </div>
    </dialog>
  )
}

export function PersonView({
  userId,
  onBack,
}: Readonly<{ userId: string; onBack: () => void }>) {
  const isPhone = useMediaQuery('(max-width: 767px)')
  const member = usePartySession(({ members }) =>
    members.find((one) => one.userId === userId)
  )
  if (!member || member.role === 'host') return null
  const Frame = isPhone ? PersonSheet : PersonPanel
  return <Frame member={member} onBack={onBack} />
}
