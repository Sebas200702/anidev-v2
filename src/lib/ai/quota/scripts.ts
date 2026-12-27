/**
 * Lua scripts of the quota ledger. A script runs atomically, so every app
 * instance sees the same counters.
 *
 * @module lib/ai/quota/scripts
 */

/** ARGV holds `cost, max, ttl` per key. All keys are charged, or none. */
export const RESERVE_SCRIPT = `
for i = 1, #KEYS do
  local used = tonumber(redis.call('GET', KEYS[i]) or '0')
  if used + tonumber(ARGV[i * 3 - 2]) > tonumber(ARGV[i * 3 - 1]) then
    return 0
  end
end
for i = 1, #KEYS do
  redis.call('INCRBY', KEYS[i], ARGV[i * 3 - 2])
  redis.call('EXPIRE', KEYS[i], ARGV[i * 3])
end
return 1
`

/**
 * KEYS[1] marks the reservation as corrected, so a command ioredis resends
 * after a reconnect changes nothing. ARGV holds one signed delta per other
 * key; expired windows are not recreated.
 */
export const ADJUST_SCRIPT = `
if not redis.call('SET', KEYS[1], 1, 'NX', 'EX', 3600) then return 0 end
for i = 2, #KEYS do
  if redis.call('EXISTS', KEYS[i]) == 1 then
    local used = redis.call('INCRBY', KEYS[i], ARGV[i - 1])
    if used < 0 then redis.call('INCRBY', KEYS[i], -used) end
  end
end
return 1
`
