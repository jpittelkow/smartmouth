// Salty isn't cut off (owner, 2026-11-27): a pause waits for his audio, measured from the files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rules, type TriviaState } from '@smartmouth/game-trivia';
import { VoiceBank } from '../src/voice.ts';

const LINES = fileURLToPath(new URL('../../../content/voice/lines.json', import.meta.url));

test('a pause is held until Salty finishes, never shortened, and question timers are left alone', () => {
  const reveal = { stage: 'reveal', stageEnds: 10_000 } as unknown as TriviaState;
  assert.equal(rules.holdStage(reveal, 15_000).stageEnds, 15_000);
  assert.equal(rules.holdStage(reveal, 5_000).stageEnds, 10_000);
  const question = { stage: 'question', stageEnds: 10_000 } as unknown as TriviaState;
  assert.equal(rules.holdStage(question, 15_000).stageEnds, 10_000);
  const final = { stage: 'final', stageEnds: null } as unknown as TriviaState;
  assert.equal(rules.holdStage(final, 15_000).stageEnds, null);
});

test('clip lengths come from file sizes: mp3 at 16 bytes a ms, wav at 48, missing files count as 0', () => {
  const media = mkdtempSync(join(tmpdir(), 'sm-media-'));
  mkdirSync(join(media, 'voice', 'v'), { recursive: true });
  writeFileSync(join(media, 'voice', 'v', 'a.mp3'), Buffer.alloc(16_000));
  writeFileSync(join(media, 'voice', 'v', 'b.wav'), Buffer.alloc(44 + 48_000));
  const bank = new VoiceBank(LINES, join(media, 'manifest.json'), media);
  assert.equal(bank.clipsMs(['/media/voice/v/a.mp3', '/media/voice/v/b.wav', '/media/voice/v/gone.mp3']), 2000);
  assert.equal(new VoiceBank(LINES, join(media, 'manifest.json')).clipsMs(['/media/voice/v/a.mp3']), 0);
});

test('a quiet lobby gets Salty talking, less often each time, and he stops after 15 quiet minutes', async () => {
  const { RoomStore } = await import('../src/rooms.ts');
  const { idleCue } = await import('../src/salty.ts');
  const store = new RoomStore();
  const room = store.create(0);
  room.hostConnected = true;
  room.lastActive = 0;
  assert.equal(idleCue(room, 10_000), false, 'not yet');
  assert.equal(idleCue(room, 31_000), true);
  assert.equal(room.salty.pending, 'lobbyEmpty', 'nobody here yet');
  room.salty.pending = null; room.salty.spokeAt = 31_000;
  assert.equal(idleCue(room, 31_000 + 40_000), false, 'the gap grows to 45 s');
  assert.equal(idleCue(room, 31_000 + 46_000), true);
  store.join(room, { name: 'One', band: 'grownups', avatar: 0 }, 77_000);
  room.lastActive = 0; room.salty.spokeAt = 0;
  assert.equal(idleCue(room, 16 * 60_000), false, 'quiet for 15 minutes: stops');
  room.lastActive = 15 * 60_000;
  assert.equal(idleCue(room, 16 * 60_000), true);
  assert.equal(room.salty.pending, 'lobbyWaiting', 'players in, nobody has started');
});

test('the home screen opens with the welcome, and nothing cuts it off: a hello and the idle lines wait', async () => {
  const { RoomStore } = await import('../src/rooms.ts');
  const { idleCue, cueJoin, cueWelcome, updateSalty } = await import('../src/salty.ts');
  // Every welcome line is "recorded" as a 20 s wav.
  const media = mkdtempSync(join(tmpdir(), 'sm-welcome-'));
  mkdirSync(join(media, 'voice'), { recursive: true });
  writeFileSync(join(media, 'voice', 'w.wav'), Buffer.alloc(44 + 48 * 20_000));
  writeFileSync(join(media, 'voice', 'j.wav'), Buffer.alloc(44 + 48 * 2_000));
  const bank = new VoiceBank(LINES, join(media, 'manifest.json'), media);
  const welcomes = bank.lines.filter((l) => l.moment === 'welcome');
  assert.ok(welcomes.length >= 2, 'more than one way to say it');
  for (const l of welcomes) {
    assert.equal(l.spice, 'mild', 'an empty room is capped at Mild');
    assert.match(l.text, /welcome to Smartmouth/i, l.id);
    assert.match(l.text, /phone/i, `${l.id} says how to play`);
  }
  const said = [...welcomes, ...bank.lines.filter((l) => l.moment === 'join' || l.moment.startsWith('lobby'))];
  writeFileSync(join(media, 'manifest-female.json'), JSON.stringify({
    voice: 'test', model: 'test', questions: {},
    lines: Object.fromEntries(said.map((l) => [l.id, l.moment === 'welcome' ? 'w.wav' : 'j.wav'])),
    lineText: Object.fromEntries(said.map((l) => [l.id, l.text])),
  }));
  const texts = (m: string) => bank.lines.filter((l) => l.moment === m).map((l) => l.text.replace(/\[[^\]]+\]\s*/g, ''));
  const store = new RoomStore();
  const room = store.create(0);
  room.hostConnected = true;
  room.lastActive = 0;

  assert.equal(updateSalty(room, bank, 0), 20_000, 'the welcome runs 20 s');
  const first = room.salty.cue!;
  assert.ok(texts('welcome').includes(first.caption!), 'a new room opens with the welcome');

  // Someone joins 5 s in: their hello waits.
  store.join(room, { name: 'Blue Blob', band: 'grownups', avatar: 0 }, 5_000);
  cueJoin(room);
  assert.equal(updateSalty(room, bank, 5_000), 0);
  assert.equal(room.salty.cue, first, 'the welcome carries on');
  assert.equal(idleCue(room, 15_000), false, 'still talking');
  assert.equal(idleCue(room, 22_000), true, 'the welcome is over: the held hello is due');
  assert.ok(updateSalty(room, bank, 22_000) > 0);
  assert.ok(texts('join').includes(room.salty.cue!.caption!), 'now the hello');

  // An empty room: the first idle line comes 30 s after the welcome ends, not 30 s after it starts.
  const empty = store.create(0);
  empty.hostConnected = true;
  empty.lastActive = 0;
  updateSalty(empty, bank, 0);
  assert.equal(idleCue(empty, 35_000), false);
  assert.equal(idleCue(empty, 52_000), true);
  updateSalty(empty, bank, 52_000);
  assert.ok(texts('lobbyEmpty').includes(empty.salty.cue!.caption!));

  // The TV comes back to that empty lobby later: the welcome again. A blip right after it doesn't repeat it.
  cueWelcome(empty, 52_000 + 10_000);
  assert.equal(empty.salty.pending, null, 'spoke 10 s ago: a blip');
  cueWelcome(empty, 52_000 + 120_000);
  assert.equal(empty.salty.pending, 'welcome');
  updateSalty(empty, bank, 52_000 + 120_000);
  assert.ok(texts('welcome').includes(empty.salty.cue!.caption!));
  cueWelcome(room, 500_000);
  assert.equal(room.salty.pending, null, 'players are in: no welcome');
});

test('a TV that is running behind moves the end of the cue later: only for the cue being said, and only so far', async () => {
  const { RoomStore } = await import('../src/rooms.ts');
  const { idleCue, cueJoin, updateSalty, speechRunsLate, SPEECH_LATE_MAX_MS } = await import('../src/salty.ts');
  const media = mkdtempSync(join(tmpdir(), 'sm-late-'));
  mkdirSync(join(media, 'voice'), { recursive: true });
  writeFileSync(join(media, 'voice', 'w.wav'), Buffer.alloc(44 + 48 * 20_000));
  const bank = new VoiceBank(LINES, join(media, 'manifest.json'), media);
  const said = bank.lines.filter((l) => l.moment === 'welcome' || l.moment === 'join');
  writeFileSync(join(media, 'manifest-female.json'), JSON.stringify({
    voice: 'test', model: 'test', questions: {},
    lines: Object.fromEntries(said.map((l) => [l.id, 'w.wav'])), lineText: Object.fromEntries(said.map((l) => [l.id, l.text])),
  }));
  const store = new RoomStore();
  const room = store.create(0);
  room.hostConnected = true;
  room.lastActive = 0;
  assert.equal(updateSalty(room, bank, 0), 20_000);
  const key = room.salty.cue!.key;
  assert.equal(room.salty.speechEnds, 20_000, 'the estimate from the file');

  assert.equal(speechRunsLate(room, 'lobby#0', 30_000, 1_000), null, 'not the cue being said');
  assert.equal(speechRunsLate(room, key, 19_100, 1_000), null, 'a tenth of a second late: the beat after him covers it');
  assert.equal(speechRunsLate(room, key, Number.NaN, 1_000), null);
  assert.equal(speechRunsLate(room, key, -5, 1_000), null);
  assert.equal(room.salty.speechEnds, 20_000, 'none of those moved anything');

  // The first clip took 3 s to start on the TV.
  assert.equal(speechRunsLate(room, key, 20_000, 3_000), 23_000);
  assert.equal(speechRunsLate(room, key, 19_000, 4_000), null, 'the same end again: nothing new');
  // The welcome is protected to its real end: a hello for someone who joined waits for it.
  store.join(room, { name: 'Blue Blob', band: 'grownups', avatar: 0 }, 5_000);
  cueJoin(room);
  assert.equal(idleCue(room, 22_000), false, 'the estimate has passed, but he is still talking');
  assert.equal(updateSalty(room, bank, 22_000), 0);
  assert.equal(idleCue(room, 24_600), true);

  // However late the TV says it is, the cue can't run more than the limit past the estimate.
  assert.equal(speechRunsLate(room, key, 10 * 60_000, 6_000), 20_000 + SPEECH_LATE_MAX_MS);

  // A cue with nothing to hear has nothing to wait for.
  const quiet = store.create(0);
  updateSalty(quiet, new VoiceBank(LINES, join(media, 'none.json'), media), 0);
  assert.ok(quiet.salty.cue, 'captions only');
  assert.equal(speechRunsLate(quiet, quiet.salty.cue!.key, 5_000, 0), null);
});
