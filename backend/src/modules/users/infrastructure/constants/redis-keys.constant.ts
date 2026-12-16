export const LOGIN_ATTEMPTS_REDIS_KEYS = {
  ATTEMPTS_PREFIX: 'auth:login:attempts',
  LOCK_PREFIX: 'auth:login:lock',
} as const;

export const LOGIN_ATTEMPTS_REDIS_SCRIPTS = {
  RECORD_FAILURE: `
local lockTtl = redis.call('TTL', KEYS[2])
if lockTtl > 0 then
  local currentAttempts = tonumber(redis.call('GET', KEYS[1])) or tonumber(ARGV[1])
  return { currentAttempts, 1, lockTtl }
end
local attempts = redis.call('INCR', KEYS[1])
if attempts == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
if attempts >= tonumber(ARGV[1]) then
  redis.call('SET', KEYS[2], '1', 'EX', ARGV[2])
  redis.call('DEL', KEYS[1])
  return { attempts, 1, tonumber(ARGV[2]) }
end
return { attempts, 0, 0 }
`,
} as const;
