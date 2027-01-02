// Limits for servers open to everyone (hosting/README.md): the Workers' free storage and daily writes must not run out
// because one visitor keeps creating things. Each is off unless its variable is set, which tools/publish_private.mjs
// does for an open site; existing saves and links are never refused, only new ones.
//   NEW_PER_DAY      new saves, links or online players one storage object accepts a day
//   MAX_STORAGE_MB   size past which one storage object accepts nothing new
//   MAX_SAVE_KB      largest cloud save
//   MAX_ROOMS        Tag rooms open at once
//   REPLAY_DAYS      age at which sent replays and reports are deleted
const DAY = 86400000,
  ROW = "open-limits:new";
export const FULL =
  "The server can't take new saves today. Try again tomorrow.";
// The number in an environment variable, or 0 (no limit).
export const limitOf = (env, name) => Math.max(0, Number(env?.[name]) || 0);

// True when this object may store one more new thing, which it then counts in one row.
export async function acceptsNew(storage, env, now = Date.now()) {
  const megabytes = limitOf(env, "MAX_STORAGE_MB"),
    daily = limitOf(env, "NEW_PER_DAY");
  if (megabytes && (storage.sql?.databaseSize || 0) > megabytes * 1048576)
    return false;
  if (!daily) return true;
  const day = Math.floor(now / DAY),
    row = await storage.get(ROW),
    count = row?.day === day ? row.count : 0;
  if (count >= daily) return false;
  await storage.put(ROW, { day, count: count + 1 });
  return true;
}
