# A private copy on the web

`tools/publish_private.mjs` puts the installable game and its online servers (cloud saves, rooms, replays, statistics) on
your own Cloudflare account, free plan, behind a password.

- **One public address.** `gate.mjs` answers only the sign-in form and the app's icon until the password is right. Every file goes through
  it (`run_worker_first`), preview addresses are off, and without the password secret it refuses everything.
- **Servers without an address.** The three server Workers can be reached only through the gate, at `/online/rooms`,
  `/online/replays` and `/online/stats`. Being on the game's own address, the sign-in covers them too.
- **Two passwords,** yours and a friend's, made by the script and kept in the git-ignored `local/private-site/`.
  They are never in the repository. Replacing one signs out only the devices that used it.

## Publish or update

You need Node.js and what `tools/build_android.py` needs. On Windows run `tools/publish_private.cmd`; elsewhere
`node tools/publish_private.mjs`. The first time it asks for the address and opens the browser for Cloudflare's
sign-in. It publishes a test file first, checks from outside that nothing answers without the password, and only then
sends the game.

| Command                         | What it does                                |
| ------------------------------- | ------------------------------------------- |
| `--prepare`, then `--built`     | build first, publish later                  |
| `--check`                       | check the published copy again              |
| `--new-password owner`/`friend` | replace one password                        |
| `--off`                         | take the game off the web; cloud saves stay |
| `--local`                       | try everything on `http://localhost:8790`   |

To delete everything, cloud saves included, also delete `sala-rooms`, `sala-replays` and `sala-stats` in the Cloudflare
dashboard (Workers & Pages). On a device that already has the game offline, open `/login` to sign in again after a
password change.

## Opening it to everyone

Off until you decide. Fill in `android/web/src/core/edition.js` first (name, address, contact for removal requests,
repository): `node tools/publish_private.mjs --open` refuses to start while one is missing. The domain must already be
on the same Cloudflare account. The private copy stays where it is, with its password and the same servers.

- **No password, free files.** Cloudflare answers the game's files itself, without counting them; only `/online/*` and
  the music and videos (Safari needs byte ranges) go through the Worker and count toward the daily 100,000.
- **Limits.** 240 online requests a minute per address, plus what `multiplayer/shared/open-limits.mjs` caps: new cloud
  saves, links and replays a day, their size, the storage of each object, rooms open at once. Replays and reports are
  deleted after 30 days. Existing saves are always updated. `LIMITS` in the script holds the numbers.
- **What they don't stop.** A flood of requests still uses up the day's 100,000, and online play then stops until 00:00
  UTC (the files keep loading). On your own domain, add a rate limiting rule for `/online/` under Security in the
  Cloudflare dashboard: it refuses requests before they reach the Worker.
- **Try it first:** `--open --local`, on `http://localhost:8790`.

## Free plan

100,000 requests a day, past which the site stops answering until 00:00 UTC; nothing is charged. A full offline download
is about 7,400 requests, later updates fetch only changed files.
