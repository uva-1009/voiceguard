/**
 * Daytona sandboxes: scam links and heavy ML must never run on the victim's phone or our server.
 *  - Evidence Lab: one fresh sandbox per scam case opens the scammer's link in headless Chromium,
 *    screenshots it, hashes every artifact, then the sandbox is ARCHIVED as a preserved record.
 *  - Deepfake Detector: a warm sandbox runs a Hugging Face wav2vec2 anti-spoof model.
 *  - Scam-site simulator (demo only): a public sandbox serves our labelled fake bank page, so the
 *    demo never touches real criminal infrastructure.
 */
import { Daytona, Image, type Sandbox } from '@daytonaio/sdk';
import { readFileSync } from 'node:fs';
import { cfg } from '../config.ts';

export const daytonaEnabled = () => !!cfg.daytonaKey;
const dt = () => new Daytona({ apiKey: cfg.daytonaKey });
const file = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url));

export const labImage = () => Image.debianSlim('3.12').pipInstall(['playwright']).runCommands('playwright install --with-deps chromium');

// ---------- Scam-site simulator ----------
let scamSite: { sandbox: Sandbox; url: string } | null = null;
export async function ensureScamSite(): Promise<string> {
  if (scamSite) return scamSite.url;
  const sandbox = await dt().create({ public: true, labels: { app: 'voiceguard', role: 'scam-site-simulator' }, autoStopInterval: 60 } as any);
  await sandbox.process.executeCommand('mkdir -p /tmp/site');
  await sandbox.fs.uploadFile(file('demo/phish.html'), '/tmp/site/index.html');
  await sandbox.process.executeCommand('nohup python3 -m http.server 8000 --directory /tmp/site > /tmp/site.log 2>&1 &');
  await new Promise((r) => setTimeout(r, 1500));
  const link: any = await sandbox.getPreviewLink(8000);
  scamSite = { sandbox, url: link.url };
  return link.url;
}

// ---------- Evidence Lab ----------
export interface LabFindings {
  sandboxId: string; url: string; engine: string; final_url: string; redirects: unknown[]; title: string;
  has_password: boolean; has_otp: boolean; form_actions: string[]; brands: string[]; files: Record<string, string>;
  error: string | null; captured_at: string; screenshot?: Buffer; archived: boolean;
}

/**
 * demoPage: serve our labelled fake bank page on localhost INSIDE the lab sandbox and open that.
 * Sandboxes on restricted network tiers cannot reach other sandboxes' public preview URLs, and the
 * demo must never touch real criminal infrastructure, so this keeps the whole flow self-contained.
 */
export async function detonate(url: string, caseId: string, demoPage = false): Promise<LabFindings> {
  const d = dt();
  let sandbox: Sandbox;
  try {
    sandbox = await d.create({ snapshot: cfg.labSnapshot, labels: { app: 'voiceguard', role: 'evidence-lab', case: caseId } } as any);
  } catch {
    // Snapshot not built yet: plain sandbox; detonate.py falls back to an HTTP fetch (no screenshot).
    sandbox = await d.create({ labels: { app: 'voiceguard', role: 'evidence-lab', case: caseId } } as any);
  }
  await sandbox.fs.uploadFile(file('sandbox/detonate.py'), '/tmp/detonate.py');
  if (demoPage) {
    await sandbox.process.executeCommand('mkdir -p /tmp/site/verify');
    await sandbox.fs.uploadFile(file('demo/phish.html'), '/tmp/site/verify/index.html');
    await sandbox.process.executeCommand('nohup python3 -m http.server 8000 --directory /tmp/site > /tmp/site.log 2>&1 &');
    await new Promise((r) => setTimeout(r, 1200));
    url = 'http://localhost:8000/verify/';
  }
  const res = await sandbox.process.executeCommand(`python3 /tmp/detonate.py '${url.replace(/'/g, '')}' /tmp/evidence`, undefined, undefined, 60);
  const line = res.result.trim().split('\n').filter((l) => l.startsWith('{')).pop();
  if (!line) throw new Error(`lab produced no findings (exit ${res.exitCode}): ${res.result.slice(-200)}`);
  const f = JSON.parse(line);
  let screenshot: Buffer | undefined;
  if (f.files?.['screenshot.png']) screenshot = await sandbox.fs.downloadFile('/tmp/evidence/screenshot.png');
  let archived = false;
  try { await sandbox.stop(); await sandbox.archive(); archived = true; } catch { /* keep it stopped */ }
  return { ...f, sandboxId: sandbox.id, screenshot, archived };
}

// ---------- Deepfake Detector (warm sandbox) ----------
let ml: { sandbox: Sandbox; ready: boolean } | null = null;
let warming: Promise<void> | null = null;

export function warmDeepfake(): Promise<void> {
  if (warming) return warming;
  warming = (async () => {
    const sandbox = await dt().create({ labels: { app: 'voiceguard', role: 'deepfake-detector' }, autoStopInterval: 120 } as any);
    ml = { sandbox, ready: false };
    await sandbox.fs.uploadFile(file('sandbox/deepfake.py'), '/tmp/deepfake.py');
    const r = await sandbox.process.executeCommand(
      'pip install -q --index-url https://download.pytorch.org/whl/cpu torch && pip install -q transformers numpy && '
      + 'python3 -c "from transformers import pipeline; pipeline(\'audio-classification\', model=\'MelodyMachine/Deepfake-audio-detection-V2\')" && echo READY',
      undefined, undefined, 900);
    if (!r.result.includes('READY')) throw new Error(`deepfake warm-up failed: ${r.result.slice(-200)}`);
    ml.ready = true;
  })();
  warming.catch((e) => { console.warn('[daytona] deepfake warm-up failed:', e.message); warming = null; });
  return warming;
}

export const deepfakeState = () => (ml?.ready ? 'live' : warming ? 'warming' : 'cold');

export async function detectDeepfake(wav: Buffer): Promise<{ synthetic: number; label: string; model: string; sandboxId: string }> {
  if (!ml?.ready) { warmDeepfake(); throw new Error('deepfake sandbox still warming up'); }
  await ml.sandbox.fs.uploadFile(wav, '/tmp/clip.wav');
  const r = await ml.sandbox.process.executeCommand('python3 /tmp/deepfake.py /tmp/clip.wav', undefined, undefined, 60);
  const line = r.result.trim().split('\n').filter((l) => l.startsWith('{')).pop();
  if (!line) throw new Error(`no score: ${r.result.slice(-200)}`);
  return { ...JSON.parse(line), sandboxId: ml.sandbox.id };
}
