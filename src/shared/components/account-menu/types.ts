/**
 * @module shared/components/account-menu/types
 */
export type AccountMenuIcon =
  | 'userEdit'
  | 'palette'
  | 'adjustments'
  | 'mailCheck'

export interface AccountMenuEntry {
  readonly label: string
  readonly href: string
  readonly icon: AccountMenuIcon
}
