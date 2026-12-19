/**
 * One-time setup, run after keys are in .env:  npm run setup
 *  1. Qwen TTS generates the scammer's synthetic voice clips into audio/ (w1-w4 = call windows, s1-s3 = follow-ups).
 *  2. Daytona builds the Evidence Lab snapshot (Python + Playwright + Chromium) so each case sandbox starts in seconds.
 * Each step is skipped (with a message) if its key is missing; the app still runs on fallbacks.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { Daytona } from '@daytonaio/sdk';
import { cfg } from '../src/config.ts';
import { scenario } from '../src/scenario.ts';
import { tts } from '../src/agents/qwen.ts';
import { labImage } from '../src/agents/daytona.ts';

const audioDir = new URL('../audio/', import.meta.url);
mkdirSync(audioDir, { recursive: true });

async function voices() {
  if (!cfg.qwenKey) return console.log('⏭  Qwen key missing: skipping voice generation (browser speech will be used).');
  const lines: [string, string][] = [
    ...scenario.windows.map((w, i) => [`w${i + 1}.wav`, w.text] as [string, string]),
    ...scenario.turns.map((t, i) => [`s${i + 1}.wav`, t.scammer] as [string, string]),
  ];
  for (const [name, text] of lines) {
    try {
      writeFileSync(new URL(name, audioDir), await tts(text, cfg.scammerVoice));
      console.log(`✅ audio/${name}`);
    } catch (e: any) { console.log(`❌ audio/${name}: ${e.message}`); }
  }
}

async function snapshot() {
  if (!cfg.daytonaKey) return console.log('⏭  Daytona key missing: skipping Evidence Lab snapshot.');
  const d = new Daytona({ apiKey: cfg.daytonaKey });
  try {
    const s = await d.snapshot.get(cfg.labSnapshot);
    return console.log(`✅ Daytona snapshot "${cfg.labSnapshot}" already exists (${(s as any).state}).`);
  } catch { /* build it */ }
  console.log(`⏳ Building Daytona snapshot "${cfg.labSnapshot}" (Python + Playwright + Chromium). This takes a few minutes…`);
  try {
    await d.snapshot.create({ name: cfg.labSnapshot, image: labImage() } as any, { onLogs: (l) => process.stdout.write('.'), timeout: 900 });
    console.log(`\n✅ Snapshot "${cfg.labSnapshot}" ready.`);
  } catch (e: any) { console.log(`\n❌ Snapshot build failed: ${e.message}. The lab will fall back to a plain sandbox (no screenshot).`); }
}

await voices();
await snapshot();
console.log(existsSync(new URL('w1.wav', audioDir)) ? '\nDone. Run: npm start' : '\nDone (no audio clips). Run: npm start');
