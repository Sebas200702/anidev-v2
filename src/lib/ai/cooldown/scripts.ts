/**
 * @module lib/ai/cooldown/scripts
 */

/** Sets the pause unless a longer one is already running. */
export const COOLDOWN_SCRIPT = `
if redis.call('PTTL', KEYS[1]) < tonumber(ARGV[1]) then
  redis.call('SET', KEYS[1], 1, 'PX', ARGV[1])
end
return 1
`
