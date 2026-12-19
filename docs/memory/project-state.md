# Project state

_Last updated: 2026-11-26 (overnight build)_

## Phase
Milestone 1: **steps 1–5 built and deployed** (ADR 0019). Waiting on the first family playtest and the owner's pick
of Salty's voice. All ADRs except 0021 are **Proposed** (the owner will review them later).

## What exists
- **Live:** https://play.303.social is the LoudMouth container `smartmouth` on port 8470, through the Cloudflare tunnel (route
  made 2026-11-26). Since 2026-12-05 it is an ordinary Unraid container (template `deploy/unraid/smartmouth.xml`, Autostart on),
  not a Compose Manager stack. Deploy with `bash scripts/deploy.sh`. The settings file is `/mnt/apps/appdata/smartmouth/.env` (ADMIN_PASSWORD,
  OPENROUTER_API_KEY = its own key with spend limits set in OpenRouter since 2026-11-27, TRUSTED_PROXIES=172.17.0.1). Data lives in
  `/mnt/apps/appdata/smartmouth/data` (SQLite, `media/voice`, `voice/manifest.json` + salt).
- **TV app** (`apps/tv`): installed on the **office Chromecast** (`192.168.1.109`) only, defaulting to play.303.social.
  Tested there with the real remote keys over adb. **Not on the office TCL TV itself: owner wants it on the Chromecast
  only** (2026-11-27; it was installed there briefly and removed).
- **Server** (`apps/server`): rooms, codes, reconnects, admin password, the question library and its API, the game
  runtime (picks per band, timers, records plays), and Salty (`salty.ts`/`voice.ts`: server-picked lines under the spice
  limit, a bleeped caption and clips per cue). 43 tests.
- **Home screen welcome** (2026-12-04): a new room's first words are Salty's `welcome` line (the name, then how to play);
  a join hello and the idle lines wait until it ends (`salty.ts` `cueWelcome`, `welcomeUntil`).
- **Trivia** (`packages/games/trivia`): pure rules. Views are in `apps/web/src/games/trivia/`.
- **Question generator** (2026-11-27): admin > Generate. Type a topic, tick ages; it researches on the web, writes, and a second
  model checks blind; what passes goes live and is voiced automatically (ADR 0011 revision). `generator.ts`, `ai.ts`, `voiceRunner.ts`.
- **Web:** `/host` (lobby, game, Salty's caption strip with audio and a talking grin, the Back menu), `/play` (join, blob, game
  controller, kid mode during a Little's turn), `/admin` (password, library, editor, coverage, export/import).
- **Content:** 103 seed questions (`content/seed/questions.json`, all live; Little ones show word cards), about 130 Salty
  lines (`content/voice/lines.json`).
- **Voice:** two room voices since 2026-11-27, chosen by a grown-up on the phone (`admin:voice`): male = ElevenLabs
  `harry`, female = `jessica` (owner's picks). Delivery follows spice: Mild and Little moments Nice (`[warmly]`), the rest Snarky
  (`[sarcastic]`); grown-up questions get both readings. Each voice has `voice/manifest-<male|female>.json`.
  Round-2 audition: /media/voice/audition-elevenlabs/index.html. Round 1: five-style audition at https://play.303.social/media/voice/audition/index.html (8 voices). The provisional bank
  voice is `google/gemini-2.5-pro-tts:Algenib` (385 clips). Tool: `tools/voice/voice.mjs`.
- **Code hosting:** public GitHub `jpittelkow/smartmouth` (ADR 0021), MIT.

## Next
- **2026-12-19:** branch `claude/relaxed-carson-pnd11j` makes the TV download each of Salty's clips whole before it
  plays (the owner heard his voice stutter). Not deployed or heard on the TV yet. Shared questions for everyone are
  planned in ADR 0026 (Proposed), not built.
- **Deployed and converted 2026-12-08:** the server runs `main` at `8d45cb8` (the work from branch
  `claude/salty-audio-lag`: Salty no longer cut off on a slow TV; recordings saved as mp3; ffmpeg in the image), and
  `voice.mjs convert` has been run: every manifest names only mp3 now, and Cloudflare caches the clips. Still open:
  the owner plays on the Shield to hear whether Salty's lag is gone; the old wav files are still on the server
  (`-e DELETE_WAV=1` on a later `convert` run removes them, `tools/voice/README.md`).
0. **Game #2 is decided (owner, 2026-11-27): a hidden-traitor game inspired by the TV show "The Traitors"**
   (secret traitors among the players, round-table votes to banish, night "murders"). **Design drafted 2026-11-27** as a
   Claude Doc, "Smart Mouth: Traitors Mode Design" (https://claude.ai/artifact/2vHrDkftuZKsf1YBcc5QHg): working name
   Snake Manor, roles Guests/Snakes/Ghosts, 5-10 players, trivia missions with Dagger-paying sabotage, identical night
   screens, Salty as "Lord of the Manor". **Recorded in the repo as ADR 0022 (rules), 0023 (hidden information) and
   0024 (drama sequences), plus design guide §8 (look and persona)**, all Proposed, no code yet. ADR 0022's five open items were answered by the owner on 2026-11-27.
   **Build plan: ADR 0019 Milestone 3, steps 10-17. Steps 10-16 built 2026-11-27** (game id `snakes`, code in
   `packages/games/snakes`, `apps/server/src/adapters/snakes.ts`, `apps/web/src/games/snakes/`); not deployed. Its sounds
   are Web Audio placeholders and its 98 lines aren't voiced yet. Step 17 (family playtest) is next.
   Medieval-look mockups: `docs/design/mockups/snake-manor.html` (artifact https://claude.ai/artifact/UR6VZ46KUoY3fcriACf42k), draft 1, with a
   playable banishment reveal (synced sound and visuals); the doc's "Drama" section holds the sound and pacing rules.
1. The owner picks Salty's voice; rerun `bank` with that `VOICE` if it changes.
2. The first family playtest on the office TV, with sound.
3. Back actually pauses; the kid-mode lock; more tracking (results by age band, which wrong answer people pick, the average answer time
   fix); images (on the question itself, uploads, AI-made Little pictures); 

## Logged for later (owner, 2026-11-27)
- **Drunk mode: built and live 2026-11-27 (d3d60b0).** Spice `drunk` above Filthy (grown-ups only); Salty's 4 stages follow game progress, with a bar tab across games; 77 voiced lines; drinking sounds in `media/sounds/drunk/` (map in `apps/server/src/drunk.ts`). Script and design: `docs/design/drunk-salty-script.md`. Not yet played by the family or checked on the TV.