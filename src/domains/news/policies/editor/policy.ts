/**
 * Who may review and publish news: the accounts listed in `NEWS_EDITOR_IDS`.
 *
 * @module domains/news/policies/editor/policy
 * @remarks
 * The one place that decides it, from the session account id only. There is no
 * role stored anywhere that a bug could raise.
 */
import { isRealUser } from '@auth/utils/is-real-user'
import { env } from '@config/env'

/** @returns The editor's account id, or `null` for everybody else. */
export const editorIdOf = (locals: Pick<App.Locals, 'user'>): string | null => {
  const { user } = locals
  if (!user?.id || !isRealUser(user)) return null
  const listed = env.NEWS_EDITOR_IDS?.split(',').map((id) => id.trim()) ?? []
  return listed.includes(user.id) ? user.id : null
}
