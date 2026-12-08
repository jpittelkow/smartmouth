// Every recording the game plays is an mp3 (ADR 0013). Gemini only answers in wav, three times the size, and
// Cloudflare doesn't keep wav at all, so each play of one came from the home server (measured 2026-12-08). This
// turns a recording into the mp3 that is saved. Needs ffmpeg, which the server's image has.
import { spawn, spawnSync } from 'node:child_process';

export const hasFfmpeg = () => spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;

/**
 * Any audio ffmpeg can read, as mp3 at a constant 128 kbit/s: the rate the server measures a clip's length by
 * (voice.ts `clipsMs`, 16 bytes a ms). No tags and no info frame, so the file is nothing but sound at that rate.
 * The sound itself isn't changed: same sample rate, same channels, no levelling.
 */
export function toMp3(audio) {
  return new Promise((ok, bad) => {
    const p = spawn('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-vn', '-map_metadata', '-1',
      '-c:a', 'libmp3lame', '-b:a', '128k', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3', 'pipe:1',
    ], { stdio: ['pipe', 'pipe', 'pipe'] });
    const out = [];
    let err = '';
    p.stdout.on('data', (b) => out.push(b));
    p.stderr.on('data', (b) => { err = (err + b).slice(-400); });
    p.on('error', (e) => bad(new Error(`ffmpeg did not start: ${e.message}`)));
    p.on('close', (code) => {
      const mp3 = Buffer.concat(out);
      if (code === 0 && mp3.length > 0) ok(mp3); else bad(new Error(`ffmpeg could not make an mp3: ${err.trim().split('\n')[0] || `exit ${code}`}`));
    });
    // ffmpeg may stop reading early on a bad file; its exit code says so.
    p.stdin.on('error', () => {});
    p.stdin.end(audio);
  });
}
