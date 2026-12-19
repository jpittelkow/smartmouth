# Gotchas

Non-obvious traps, workarounds and lessons learned. One bullet each, with the date found.
_Last updated: 2026-12-19_

## Server / TypeScript
- Node runs the server's `.ts` directly, and that works across npm workspaces because Node resolves the workspace symlink to
  its real path outside `node_modules` (type stripping is off inside `node_modules`). Confirmed 2026-11-26.
- The WebSocket origin check must allow the server's own host (`Origin` host == request `Host`). Without it, a page the
  server itself served was refused whenever `PUBLIC_URL` was unset (found 2026-11-26).
- Cloudflare sends HTTPS on to the app as plain HTTP. Trust `X-Forwarded-Proto` if the app ever builds absolute URLs from the
  request. Today it uses `PUBLIC_URL` instead (2026-11-26).

## Web
- Every response carries a Content-Security-Policy (`apps/server/src/headers.ts`, 2026-11-27). App pages: scripts and network
  from the same origin only, images also `data:`/`blob:`. A new external script, font, image host or API call is blocked
  until it's added there. `/media` pages may use inline script and style but get no fetch/XHR/socket. Don't add `sandbox`
  there: it blocks localStorage (the sounds page) and, with CORP, the page's own recordings.
- The phone's blob picker must show only right after joining. Showing it on every load sent reconnecting phones back
  to the picker (found 2026-11-26).
- The TV design needs a `--stage` panel: ink outlines and shadows are invisible on the `--ink` background (found
  while drawing the mockups, 2026-11-26; design guide §5.4).

## TV app (from the 2026-11-26 build)
- Gradle on this PC fails with "Unable to establish loopback connection" unless it's run with the sandbox off and
  `JAVA_TOOL_OPTIONS='-Djdk.net.unixdomain.tmpdir=C:\tmp\gradle-sock' TEMP='C:\tmp' TMP='C:\tmp'`.
  The command is in `apps/tv/README.md`.
- A `--` inside an XML comment in `AndroidManifest.xml` is invalid XML, and it fails the build with a vague MergeFailureException.
- The TV banner spells the name as vector paths (vector drawables can't hold text), so it needs redrawing on a rename.
- A WebView `<video>` with no poster shows a grey play button unless `getDefaultVideoPoster` is overridden. That's already done.

## Deploy and server (2026-11-26)
- This Windows checkout holds CRLF copies of some files, which bash on the server rejects (`pipefail: invalid option`).
  `deploy.sh` reads the stack files with `git show HEAD:...`, which are always LF.
- The container is an ordinary Unraid one on Docker's default `bridge` network since 2026-12-05 (template
  `deploy/unraid/smartmouth.xml`, on the server as `my-smartmouth.xml`; no Compose Manager stack any more). The tunnel's
  traffic reaches it from `172.17.0.1` (that network's gateway; measured 2026-12-05), which is what `TRUSTED_PROXIES` in
  the server `.env` holds. A change of network means measuring again (`netstat -tn` inside the container while a public
  page is open) and updating it.
- Editing `/mnt/apps/appdata/smartmouth/.env` needs the container **made again**: Apply on its Edit page in Unraid's Docker
  tab, `/usr/local/emhttp/plugins/dynamix.docker.manager/scripts/update_container smartmouth` over ssh, or a deploy.
  `docker restart` keeps the old values.
- **No quotes in the server `.env`** (2026-12-05): the template hands the file to `docker run --env-file`, which takes each
  line as is, so `ADMIN_PASSWORD="x"` would make the password `"x"` with the quotes. (The old compose stack stripped
  them.) No comment after a value either.
- Restarting the container (a deploy) kills any `docker exec` voice run inside it. Don't deploy while `voice.mjs` is running.
- Test games played against the live server count in the question stats. Wipe them after testing (journal 2026-11-26 has the
  one-liner).

## Voice (2026-11-26)
- `content/voice/lines.json` holds every game's lines (trivia's plain moments, Snake Manor's `sm-*`). A rewrite must replace
  only its own game's moments and keep the rest: a trivia rewrite on 2026-11-27 dropped Snake Manor's 98 lines (restored from
  `289dedc`). The `snakes-platform` test catches it.
- OpenRouter lists speech models at `/api/v1/audio/speech/models/<id>`, not in `/api/v1/models`. `openai/gpt-4o-mini-tts` isn't
  there.
- Gemini TTS returns only wav or pcm (about 48 KB a second); the tool converts it to mp3 before saving. ElevenLabs stock voices retire on 2026-12-31. Fish Audio S2.1 Pro works with no
  voice given and takes `instructions`.
- One request at a time: the shared key's in-flight budget gives 402s for parallel calls (found by Crayon Box).
- Lyria 3 music on OpenRouter returns audio only with `"modalities": ["text", "audio"]` and `"stream": true` (base64 mp3 in
  `choices[0].delta.audio.data`). Without them it still charges $0.04 and returns just `<instrumental>` (2026-11-27, `tools/sounds/README.md`).
- The server's estimate of a cue's length is only the clips' own running time. How late the TV starts them is told
  by the TV (`host:speech`, 2026-12-08): a new way of playing Salty on the TV has to keep sending it, or pauses go
  back to cutting him off on a slow device.
- Cloudflare does **not** keep wav: it caches by file extension, and wav isn't on its list (measured 2026-12-08:
  `cf-cache-status: DYNAMIC` for Gemini's wav clips, `HIT` for mp3). A wav the game plays is fetched from the home
  server on every play, at three times an mp3's size. So recordings are saved as mp3 (`tools/voice/mp3.mjs`); a new
  kind of file for the game should have an extension on Cloudflare's list too.
- The recording tool needs ffmpeg (in the image since 2026-12-08) for any voice that answers in wav. mp3s must stay
  128 kbit/s with no tags: the server measures a clip's length as 16 bytes a ms.
- Salty's lines are usually Cloudflare **misses** even as mp3: about 2,000 clips, each heard rarely, so most plays come
  through the tunnel from the home server. The TV downloads a clip whole before playing it (2026-12-19). Streaming
  stuttered when the transfer paused. Keep it that way for any new player of his voice.
- Cloudflare keeps `/media` files for a year, response headers included. After a header change, old copies still carry
  the old headers (a cached CORP header stopped the sound audition playing, 2026-11-27): link to `?v=<stamp>` or purge.

## Office Chromecast
- The TV app keeps its WebView page alive in the background for hours, so a deploy didn't reach the TV (2026-11-27: an
  hour-old page showed none of the day's changes). Since `e640d25` the page reloads itself when it reconnects or comes
  back to the foreground and the server's script name differs (`reloadIfStale` in `apps/web/src/socket.ts`). To force it
  by hand: `adb shell am force-stop app.smartmouth.tv`, then launch it.
- GlanceTV's screensaver stays over a newly launched app until a key wakes the device (`input keyevent KEYCODE_WAKEUP`).

## Tooling
- Headless Chromium never blocks sound, even with `--autoplay-policy=document-user-activation-required` (2026-12-08).
  To test the "press a key" hint, make `HTMLMediaElement.prototype.play` reject with `NotAllowedError` in an init script.
- `new Audio()` players aren't in the page, so their media events never reach `document` listeners. A browser test
  hooks `HTMLMediaElement.prototype.play` to listen (2026-12-19).
- Playwright isn't installed in this repo yet. The 2026-11-26 browser check borrowed it from `code/kidsapp/node_modules`
  with `NODE_PATH`.
- Writing many files with bash heredocs failed in this environment ("unexpected EOF"). Use the file tools instead.
