export const USER_REDIS_KEYS = {
  SESSION_SET_PREFIX: 'user:session:set',
  SESSION_DATA_PREFIX: 'user:session:data',
} as const;

export const USER_REDIS_SCRIPTS = {
  RENEW_SESSION: `
if redis.call('SISMEMBER', KEYS[1], ARGV[1]) ~= 1 then
  return 0
end
local serializedSession = redis.call('GET', KEYS[2])
if not serializedSession then
  redis.call('SREM', KEYS[1], ARGV[1])
  return 0
end
local decoded, sessionData = pcall(cjson.decode, serializedSession)
if not decoded or type(sessionData) ~= 'table' then
  redis.call('SREM', KEYS[1], ARGV[1])
  redis.call('DEL', KEYS[2])
  return 0
end
sessionData.lastActive = ARGV[2]
redis.call('SET', KEYS[2], cjson.encode(sessionData), 'EX', ARGV[3], 'XX')
return 1
`,
  VALIDATE_SESSION: `
if redis.call('SISMEMBER', KEYS[1], ARGV[1]) ~= 1 then
  return 0
end
if redis.call('EXISTS', KEYS[2]) ~= 1 then
  redis.call('SREM', KEYS[1], ARGV[1])
  return 0
end
return 1
`,
} as const;
