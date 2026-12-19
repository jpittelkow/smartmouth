// Plays Salty on the TV (ADR 0013): one cue at a time, its clips in order; a new cue cuts the old one off.
// The TV app's WebView allows sound without a tap; a desktop browser needs one click or key first, so the page
// shows a hint until then.
import { useEffect, useSyncExternalStore } from 'react';
import type { SaltyCue } from '@smartmouth/protocol';
import { serverNow } from '../socket.ts';

/** `sound`: what's playing is a drinking noise, not her voice (her mouth stays shut for those). */
type State = { talking: boolean; blocked: boolean; sound: boolean };
let state: State = { talking: false, blocked: false, sound: false };
const listeners = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; for (const l of listeners) l(); };

/**
 * A recording being loaded or played. Each has its own player, so a cue's clips all load at once (see `say`).
 * `ready` settles once the whole file is in memory (or loading it failed and the player streams it instead).
 */
interface Clip { src: string; el: HTMLAudioElement; ready: Promise<void>; blobUrl: string | null }
const canPlay = typeof Audio !== 'undefined';
/** Every clip that holds a player; dropped when it has been said or a new cue replaces it. */
const live = new Set<Clip>();
let current: Clip | null = null;
let queue: Clip[] = [];
let lastKey = '';
let gen = 0;

/**
 * The TV tells the server how much longer Salty will be talking (owner's Shield test, 2026-12-08: "the audio of Salty
 * seemed to lag a lot and therefore not finish"). The server times a pause from the size of the files; a clip that
 * starts late on the TV ran past that and was cut off by the next cue. The host page sets where the report goes.
 */
let report: ((key: string, endsIn: number) => void) | null = null;
export function onSpeech(fn: ((key: string, endsIn: number) => void) | null) { report = fn; }
/** The cue being said (none for a one-off clip), and the end last reported for it, on this page's clock. */
let cueKey = '';
let toldEnd = 0;

/** What's left to say: the rest of the clip that's playing and the clips after it whose length is known by now. */
function tell() {
  if (!report || !cueKey || !current || current.el.paused) return;
  let ms = 0;
  for (const c of [current, ...queue]) {
    const d = c.el.duration;
    if (Number.isFinite(d)) ms += Math.max(0, d - (c === current ? c.el.currentTime : 0)) * 1000;
  }
  const end = performance.now() + ms;
  if (ms <= 0 || end < toldEnd + 200) return; // nothing new to say
  toldEnd = end;
  report(cueKey, Math.round(ms));
}

/**
 * Starts loading a clip now, so it plays the moment its turn comes.
 *
 * The whole file is downloaded before it plays, not streamed (owner, 2026-12-19: "the audio is jittering a lot,
 * like stuttering", Salty's voice only). Music and effects are a few files Cloudflare always holds; nearly every
 * line of Salty's is its own file, heard rarely, so it usually comes from the home server through the tunnel. A
 * player streaming that runs dry mid-word whenever the transfer pauses, and stops and starts. A clip is about
 * 100 KB, so waiting for all of it costs a fraction of a second, which the TV's report to the server covers (`tell`).
 * If the download fails, the player streams the file as before.
 */
function load(src: string): Clip {
  const el = new Audio();
  el.preload = 'auto';
  const clip: Clip = { src, el, ready: Promise.resolve(), blobUrl: null };
  clip.ready = fetch(src)
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
    .then((b) => {
      if (!live.has(clip)) return; // replaced before it arrived
      clip.blobUrl = URL.createObjectURL(b);
      el.src = clip.blobUrl;
    })
    .catch(() => { if (live.has(clip)) el.src = src; });
  live.add(clip);
  // A clip that can't be played is skipped. (`play()` fails too then; whichever comes first moves on, once.)
  const done = () => { if (current === clip) next(gen); };
  el.addEventListener('ended', done);
  el.addEventListener('error', done);
  // Started, or started again after waiting for the network.
  el.addEventListener('playing', () => { if (current === clip) tell(); });
  // A later clip's length arrives while an earlier one plays.
  el.addEventListener('durationchange', tell);
  return clip;
}

/** Stops a clip and lets go of its player. */
function drop(clip: Clip) {
  if (!live.delete(clip)) return;
  if (current === clip) current = null;
  clip.el.pause();
  clip.el.removeAttribute('src');
  clip.el.load();
  if (clip.blobUrl) URL.revokeObjectURL(clip.blobUrl);
  clip.blobUrl = null;
}

function next(myGen: number) {
  if (myGen !== gen) return;
  if (current) drop(current);
  const clip = queue.shift();
  if (!clip) { set({ talking: false }); return; }
  current = clip;
  void clip.ready.then(() => { if (current === clip && myGen === gen) start(clip, myGen); });
}

function start(clip: Clip, myGen: number) {
  clip.el.play().then(() => {
    if (current === clip) set({ talking: true, blocked: false, sound: clip.src.includes('/media/sounds/') });
  }).catch((e: unknown) => {
    if (current !== clip) return;
    // Autoplay blocked: wait for a click or key, then carry on from this clip.
    if (e instanceof DOMException && e.name === 'NotAllowedError') { current = null; queue.unshift(clip); set({ talking: false, blocked: true }); }
    else next(myGen);
  });
}

if (canPlay) {
  const unlock = () => { if (state.blocked) { set({ blocked: false }); next(gen); } };
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);
}

let partTimers: Array<ReturnType<typeof setTimeout>> = [];

/**
 * Say a new cue (ignored if it's the one already said). A cue in timed parts (ADR 0024) plays each part's clip at
 * its server time; a part whose time has passed by more than a few seconds (the TV reconnected) is skipped.
 *
 * Every clip of the cue starts loading as soon as the cue arrives, not when its turn comes: fetching each one only
 * then left a gap before every clip, and the gaps added up to more than the server waits.
 */
export function say(cue: SaltyCue | null) {
  if (!cue || cue.key === lastKey) return;
  lastKey = cue.key;
  gen++;
  for (const c of [...live]) drop(c);
  queue = [];
  for (const t of partTimers) clearTimeout(t);
  partTimers = [];
  cueKey = cue.key;
  toldEnd = 0;
  if (!canPlay) return;
  if (cue.parts?.length) {
    set({ talking: false });
    const myGen = gen;
    const now = serverNow();
    for (const part of cue.parts) {
      if (!part.clip || part.at < now - 3000) continue;
      const clip = load(part.clip);
      partTimers.push(setTimeout(() => {
        if (myGen !== gen) return;
        queue.push(clip);
        if (!current && !state.blocked && queue.length === 1) next(myGen);
      }, Math.max(0, part.at - now)));
    }
    return;
  }
  queue = cue.clips.map(load);
  next(gen);
}

/** A one-off clip (a Little's answer as the remote moves): plays after whatever Salty is saying. */
export function sayClip(src: string | null | undefined) {
  if (!src || !canPlay) return;
  const clip = load(src);
  if (current || queue.length) { queue.push(clip); return; }
  gen++;
  cueKey = '';
  queue = [clip];
  next(gen);
}

export function useSalty(cue: SaltyCue | null): State {
  useEffect(() => { say(cue); }, [cue?.key]);
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}
