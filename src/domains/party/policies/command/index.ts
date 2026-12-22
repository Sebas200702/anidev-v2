/**
 * Barrel for the command permission rules.
 *
 * @module domains/party/policies/command
 */
export {
  checkCommand,
  neededPermissions,
  staticPermissions,
  type CommandCheckContext,
} from './policy'
