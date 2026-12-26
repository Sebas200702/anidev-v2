/**
 * @module shared/components/account-menu/types
 */
export type AccountMenuIcon =
  | 'userEdit'
  | 'palette'
  | 'adjustments'
  | 'ticket'
  | 'mailCheck'
  | 'login2'
  | 'userPlus'

export interface AccountMenuEntry {
  readonly label: string
  readonly href: string
  readonly icon: AccountMenuIcon
  /** Shown only below `md`, where the header has no catalog nav. */
  readonly phoneOnly?: boolean
}
