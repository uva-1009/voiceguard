/**
 * VoiceGuard orchestrator. The browser drives the call timeline; this server runs the agents
 * (each behind withFallback, so the demo never breaks) and the fusion engine.
 */
import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cfg, updateConfig, withFallback } from './config.ts';
import { scenario, SCAM_DOMAIN } from './scenario.ts';
import { fuse } from './fusion.ts';
import { newCase, getCase, log, addEvidence, saveFile, casesDir } from './case.ts';
import * as qwen from './agents/qwen.ts';
import * as nosana from './agents/nosana.ts';
import * as daytona from './agents/daytona.ts';

const app = express();
app.use(express.json({ limit: '2mb' }));
const root = new URL('../', import.meta.url);
const p = (rel: string) => new URL(rel, root);
const dir = (rel: string) => fileURLToPath(p(rel)); // works on Windows too
app.use(express.static(dir('public/')));
app.use('/audio', express.static(dir('audio/')));
app.use('/demo', express.static(dir('demo/')));
app.use('/cases', express.static(fileURLToPath(casesDir)));

const audioFile = (name: string) => (existsSync(p(`audio/${name}`)) ? p(`audio/${name}`) : null);
const audioUrl = (name: string) => (audioFile(name) ? `/audio/${name}` : null);
const max = (a: number | undefined, b: number) => (typeof a === 'number' ? Math.max(a, b) : b);
const wrap = (fn: (req: express.Request, res: express.Response) => Promise<unknown>) =>
  (req: express.Request, res: express.Response) => fn(req, res).catch((e) => res.status(500).json({ error: String(e?.message || e) }));

function status() {
  return {
    qwen: qwen.qwenEnabled() ? 'live' : 'fallback',
    textModel: qwen.textProvider(),
    visionModel: qwen.visionProvider(),
    nosana: nosana.nosanaEnabled() ? 'live' : 'fallback',
    daytona: daytona.daytonaEnabled() ? (daytona.deepfakeState() === 'warming' ? 'warming' : 'live') : 'fallback',
    deepfake: daytona.daytonaEnabled() ? daytona.deepfakeState() : 'fallback',
    alook: 'manual',
  };
}

app.get('/api/status', (_req, res) => res.json(status()));
app.post('/api/settings', (req, res) => { updateConfig(req.body || {}); res.json(status()); });

/** Pre-create sandboxes ~2 minutes before the demo. */
app.post('/api/warmup', wrap(async (_req, res) => {
  if (!daytona.daytonaEnabled()) return res.json({ ok: false, note: 'no Daytona key' });
  daytona.warmDeepfake();
  const site = await withFallback('scam-site', true, () => daytona.ensureScamSite(), () => '', 60000);
  res.json({ ok: true, scamSite: site.data, note: site.note });
}));

app.post('/api/call/start', wrap(async (_req, res) => {
  const c = newCase();
  log(c, 'system', `Incoming call from ${scenario.caller}`);
  const clip = audioFile('w1.wav');
  // Deepfake check starts once per call, in parallel with the transcript analysis.
  (c as any).deepfake = withFallback('deepfake', daytona.daytonaEnabled() && !!clip,
    () => daytona.detectDeepfake(readFileSync(clip!)),
    () => ({ synthetic: scenario.syntheticFallback, label: 'synthetic', model: 'MelodyMachine/Deepfake-audio-detection-V2 (pre-computed)', sandboxId: '-' }), 90000);
  res.json({
    caseId: c.id, caller: scenario.caller, transfer: scenario.transfer,
    windows: scenario.windows.map((w, i) => ({ index: i, text: w.text, audioUrl: audioUrl(`w${i + 1}.wav`) })),
  });
}));

app.post('/api/call/window', wrap(async (req, res) => {
  const c = getCase(req.body.caseId); const i = Number(req.body.index); const w = scenario.windows[i];
  if (!w) return res.status(400).json({ error: 'bad window index' });
  const clip = audioFile(`w${i + 1}.wav`);
  const asr = await withFallback('asr', qwen.qwenEnabled() && !!clip, async () => ({ text: await qwen.transcribe(readFileSync(clip!)) || w.text }), () => ({ text: w.text }));
  c.transcript.push(asr.data.text);
  const running = c.transcript.join(' ');
  const [intent, screener] = await Promise.all([
    withFallback('intent', qwen.textEnabled(), () => qwen.analyzeIntent(running), () => ({
      intent: w.intent, urgency: w.intent, coercion: Math.max(0, w.intent - 0.1), financial_request: i >= 1 ? 0.9 : 0.2, impersonation: 0.8,
      tactics: ['family emergency', ...(i >= 1 ? ['money demand'] : []), ...(i >= 2 ? ['secrecy demand', 'urgency'] : []), ...(i >= 3 ? ['phishing link', 'OTP request'] : [])],
      reason: 'Pre-computed score for this scripted window.', urls: i >= 3 ? [`https://${SCAM_DOMAIN}/verify`] : [],
    })),
    withFallback('screener', nosana.nosanaEnabled(), () => nosana.screen(asr.data.text), () => ({ score: w.screener, label: w.screener >= 0.7 ? 'scam' : 'suspicious' }), 10000),
  ]);
  c.signals.qwenIntent = max(c.signals.qwenIntent, Number(intent.data.intent) || 0);
  c.signals.screener = max(c.signals.screener, screener.data.score);
  const fusion = fuse(c.signals);
  if (fusion.decision !== c.decision) log(c, 'fusion', `${fusion.decision}: ${fusion.reasons.join(' ')}`);
  c.decision = fusion.decision;
  res.json({ asr, intent, screener, fusion, signals: c.signals });
}));

app.get('/api/call/deepfake', wrap(async (req, res) => {
  const c = getCase(String(req.query.caseId));
  const r = await (c as any).deepfake;
  c.signals.synthetic = r.data.synthetic;
  const fusion = fuse(c.signals);
  if (fusion.decision !== c.decision) log(c, 'fusion', `${fusion.decision}: ${fusion.reasons.join(' ')}`);
  c.decision = fusion.decision;
  res.json({ ...r, fusion });
}));

/** Protect: plain app logic, no sandbox needed. */
app.post('/api/protect', wrap(async (req, res) => {
  const c = getCase(req.body.caseId);
  const ref = `HOLD-${c.id.slice(-5)}`;
  c.protect = {
    transferHeld: { ...scenario.transfer, ref },
    familyAlert: { to: 'Daughter (Mei Ling)', channel: 'SMS + Alook #family', message: `VoiceGuard blocked a suspected AI voice-clone scam call to Ah Ma. ${scenario.transfer.amount} transfer held (${ref}). Case ${c.id}.` },
  };
  log(c, 'protect', `Transfer of ${scenario.transfer.amount} held (${ref}). Family alerted.`);
  res.json(c.protect);
}));

const urlRe = /\b(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|sg|net|org|io|xyz|top)(?:\/[^\s,]*)?/gi;
const regexEvidence = (t: string) => [
  ...(t.match(urlRe) || []).map((v) => ({ type: 'website_or_app', value: v.startsWith('http') ? v : `https://${v}` })),
  ...(t.match(/\b\d{3}-\d{5,6}-\d\b/g) || []).map((v) => ({ type: 'bank_account', value: v })),
  ...(t.match(/\b[89]\d{3}\s?\d{4}\b/g) || []).map((v) => ({ type: 'phone_number', value: v })),
];

/** Decoy Auntie: turn 0 = her opening line; turns 1..3 = scammer line + her reply. */
app.post('/api/auntie/turn', wrap(async (req, res) => {
  const c = getCase(req.body.caseId); const n = Number(req.body.turn);
  let scammer: string | null = null; let evidence = { live: false, ms: 0, data: [] as any[] } as any;
  let auntie;
  if (n === 0) {
    auntie = { live: false, ms: 0, data: { text: scenario.auntieOpening }, note: 'scripted opening line' };
  } else {
    const t = scenario.turns[n - 1];
    if (!t) return res.status(400).json({ error: 'bad turn' });
    scammer = t.scammer;
    c.chat.push({ role: 'scammer', text: scammer });
    evidence = await withFallback('extract', qwen.textEnabled(), () => qwen.extractEvidence(scammer!), () => t.evidence);
    addEvidence(c, [...evidence.data, ...regexEvidence(scammer)]);
    const brain = nosana.nosanaEnabled() ? 'nosana' : 'qwen';
    auntie = await withFallback('auntie', nosana.nosanaEnabled() || qwen.qwenEnabled(),
      async () => ({ text: brain === 'nosana'
        ? await nosana.auntieBrain(c.chat).catch(() => qwen.auntieReply(c.chat))
        : await qwen.auntieReply(c.chat), brain }),
      () => ({ text: t.auntieFallback, brain: 'scripted' }), 12000);
  }
  c.chat.push({ role: 'auntie', text: auntie.data.text });
  let auntieAudio: string | null = null;
  if (qwen.qwenEnabled()) {
    try { auntieAudio = saveFile(c, `auntie-${n}.wav`, await qwen.tts(auntie.data.text, cfg.auntieVoice)); } catch { auntieAudio = null; }
  }
  // Scripted lines have pre-recorded clips (audio/a0-a3.wav) so Auntie never falls back to the browser's robot voice.
  if (!auntieAudio && (n === 0 || (auntie.data as any).brain === 'scripted')) auntieAudio = audioUrl(`a${n}.wav`);
  log(c, 'auntie', auntie.data.text);
  res.json({ scammer, scammerAudio: n > 0 ? audioUrl(`s${n}.wav`) : null, auntie, auntieAudio, evidence, allEvidence: c.evidence });
}));

/** Evidence Lab: detonate a link in a fresh Daytona sandbox, read the screenshot with Qwen VL. */
app.post('/api/lab/detonate', wrap(async (req, res) => {
  const c = getCase(req.body.caseId); const url = String(req.body.url);
  log(c, 'lab', `Link received: ${url}. Opening in a fresh Daytona sandbox.`);
  const lab = await withFallback('lab', daytona.daytonaEnabled(), async () => {
    const simulated = url.includes(SCAM_DOMAIN);
    const f = await daytona.detonate(url, c.id, simulated);
    if (f.error && !f.title) throw new Error(`lab could not open the page: ${f.error.slice(0, 100)}`);
    return { ...f, requestedUrl: url, simulatedBy: simulated ? 'labelled fake bank page served inside the lab sandbox (demo)' : null };
  }, () => ({
    sandboxId: 'pre-captured', url, requestedUrl: url, simulatedBy: 'pre-captured demo page', engine: 'chromium (pre-captured)',
    final_url: url, redirects: [], title: 'DBS digibank - Verify your account', has_password: true, has_otp: true,
    form_actions: ['https://collect.example-scam.invalid/submit'], brands: ['DBS'], files: {}, error: null, captured_at: new Date().toISOString(), archived: false,
    screenshot: existsSync(p('demo/fallback-screenshot.png')) ? readFileSync(p('demo/fallback-screenshot.png')) : undefined,
  }), 120000);
  const shot: Buffer | undefined = (lab.data as any).screenshot;
  const screenshotUrl = shot ? saveFile(c, 'screenshot.png', shot) : null;
  const { screenshot: _drop, ...findings } = lab.data as any;
  const rule = findings.has_otp || findings.has_password
    ? { verdict: 'phishing' as const, confidence: 0.9, brand: findings.brands?.[0] || 'unknown', asks_for: [findings.has_password && 'PIN or password', findings.has_otp && 'OTP'].filter(Boolean), reason: 'Page imitates a bank and asks for credentials and an OTP.' }
    : { verdict: 'suspicious' as const, confidence: 0.5, brand: 'unknown', asks_for: [], reason: 'Could not confirm what the page asks for.' };
  const vision = await withFallback('vision', qwen.visionEnabled() && !!shot, () => qwen.readScreenshot(shot!, findings), () => rule, 25000);
  c.signals.link = vision.data.verdict;
  const entry = { findings, screenshotUrl, verdict: vision.data, labLive: lab.live, visionLive: vision.live };
  c.lab.push(entry);
  saveFile(c, 'lab-findings.json', JSON.stringify(entry, null, 2));
  log(c, 'lab', `Verdict: ${vision.data.verdict} (${Math.round(vision.data.confidence * 100)}%). ${vision.data.reason}`);
  res.json({ lab: { ...lab, data: findings }, vision, screenshotUrl, fusion: fuse(c.signals) });
}));

/** Evidence pack: Qwen writes it; a template is the fallback. Saved to cases/<id>/report.md for the Guardian. */
app.post('/api/case/report', wrap(async (req, res) => {
  const c = getCase(req.body.caseId);
  const data = { caseId: c.id, startedAt: c.startedAt, caller: scenario.caller, transcript: c.transcript, signals: c.signals, decision: c.decision,
    protect: c.protect, decoyConversation: c.chat, evidence: c.evidence,
    lab: c.lab.map((l) => ({ sandboxId: l.findings.sandboxId, requestedUrl: l.findings.requestedUrl, simulatedBy: l.findings.simulatedBy, title: l.findings.title, finalUrl: l.findings.final_url, hasPassword: l.findings.has_password, hasOtp: l.findings.has_otp, formActions: l.findings.form_actions, sha256: l.findings.files, archived: l.findings.archived, verdict: l.verdict })),
    timeline: c.events };
  const report = await withFallback('report', qwen.textEnabled(), () => qwen.writeReport(data), () => template(data), 30000);
  const url = saveFile(c, 'report.md', report.data);
  saveFile(c, 'case.json', JSON.stringify(data, null, 2));
  log(c, 'report', `Evidence pack saved: ${url}`);
  res.json({ ...report, url });
}));

function template(d: any): string {
  const lab = d.lab[0];
  return `# Scam incident report: ${d.caseId}

## Summary
On ${new Date(d.startedAt).toLocaleString('en-SG', { timeZone: 'Asia/Singapore' })}, an elderly resident received a call from ${d.caller}. The caller used a likely AI-generated voice (${Math.round((d.signals.synthetic ?? 0) * 100)}% synthetic) to impersonate her grandson, claimed a car accident, demanded ${d.protect?.transferHeld?.amount ?? 'money'} and pushed a phishing link. VoiceGuard decision: **${d.decision}**. The transfer was held (${d.protect?.transferHeld?.ref ?? 'n/a'}) and family was alerted.

## Scammer identifiers
${d.evidence.map((e: any) => `- **${e.type}**: ${e.value}`).join('\n') || '- none captured'}

## Digital evidence
${lab ? `- Link: ${lab.requestedUrl} (opened via ${lab.simulatedBy ?? 'direct'})
- Daytona sandbox: ${lab.sandboxId}${lab.archived ? ' (archived as preserved evidence)' : ''}
- Page title: ${lab.title}; asks for password: ${lab.hasPassword}; asks for OTP: ${lab.hasOtp}
- Form posts to: ${(lab.formActions || []).join(', ') || 'n/a'}
- SHA-256: ${Object.entries(lab.sha256 || {}).map(([k, v]) => `${k} ${v}`).join('; ') || 'n/a'}
- Verdict: ${lab.verdict.verdict} (${Math.round(lab.verdict.confidence * 100)}%), ${lab.verdict.reason}` : '- no links detonated'}

## Transcript
${d.transcript.map((t: string) => `> ${t}`).join('\n')}

## Decoy conversation
${d.decoyConversation.map((t: any) => `- **${t.role}**: ${t.text}`).join('\n')}

## Recommended next steps
1. Do not transfer money or share any OTP.
2. Call the bank's official hotline to confirm no transactions were made.
3. File a report at police.gov.sg/i-witness or call the Police Hotline 1800-255-0000. Attach this report.
4. Call the ScamShield Helpline 1799 for advice.
`;
}

app.listen(cfg.port, () => console.log(`VoiceGuard running at http://localhost:${cfg.port}`, status()));
