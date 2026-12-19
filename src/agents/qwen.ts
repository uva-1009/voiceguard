/**
 * Qwen Cloud agents. One provider covers speech, language, vision and voice:
 *  - qwen3-asr-flash  : speech-to-text on each 5 s window
 *  - qwen-plus        : intent analyst, evidence extractor, Auntie backup brain, report writer
 *  - qwen-vl-max      : reads the Evidence Lab screenshot
 *  - qwen3-tts-flash  : voices for the demo scammer and Decoy Auntie
 */
import OpenAI from 'openai';
import { readFileSync } from 'node:fs';
import { cfg } from '../config.ts';
import type { Evidence } from '../scenario.ts';

export const qwenEnabled = () => !!cfg.qwenKey;
/**
 * Without a Qwen Cloud key, the text and vision agents run on open-weights Qwen served by Nosana
 * (Ollama's OpenAI-compatible /v1 endpoint). Speech (ASR/TTS) stays Qwen Cloud only.
 */
export const textEnabled = () => qwenEnabled() || !!cfg.nosanaUrl;
export const visionEnabled = () => qwenEnabled() || !!cfg.nosanaVlUrl;
export const textProvider = () => (qwenEnabled() ? `Qwen Cloud · ${cfg.qwenChatModel}` : `Nosana · ${cfg.nosanaModel}`);
export const visionProvider = () => (qwenEnabled() ? `Qwen Cloud · ${cfg.qwenVlModel}` : `Nosana · ${cfg.nosanaVlModel}`);
const client = () => (qwenEnabled()
  ? new OpenAI({ apiKey: cfg.qwenKey, baseURL: cfg.qwenBase })
  : new OpenAI({ apiKey: 'ollama', baseURL: `${cfg.nosanaUrl}/v1`, maxRetries: 0 }));
const visionClient = () => (qwenEnabled() ? client() : new OpenAI({ apiKey: 'ollama', baseURL: `${cfg.nosanaVlUrl}/v1`, maxRetries: 0 }));
const chatModel = () => (qwenEnabled() ? cfg.qwenChatModel : cfg.nosanaModel);
const vlModel = () => (qwenEnabled() ? cfg.qwenVlModel : cfg.nosanaVlModel);
const stripThink = (t: string) => t.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

async function chatJson<T>(system: string, user: string): Promise<T> {
  const r = await client().chat.completions.create({
    model: chatModel(), temperature: 0.1, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
  });
  const text = stripThink(r.choices[0]?.message?.content || '{}');
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1) || '{}') as T;
}

/** 1. Transcriber: one WAV window -> text. */
export async function transcribe(wav: Buffer): Promise<string> {
  const r = await client().chat.completions.create({
    model: cfg.qwenAsrModel,
    messages: [{ role: 'user', content: [{ type: 'input_audio', input_audio: { data: `data:audio/wav;base64,${wav.toString('base64')}`, format: 'wav' } } as any] }],
  });
  return (r.choices[0]?.message?.content || '').trim();
}

export interface Intent {
  intent: number; urgency: number; coercion: number; financial_request: number; impersonation: number;
  tactics: string[]; reason: string; urls: string[];
}

/** 2. Intent Analyst: scores the running transcript. */
export const analyzeIntent = (transcript: string) => chatJson<Intent>(
  `You are the Intent Analyst in a real-time phone-scam defense system protecting elderly people in Singapore.
Score the CALLER's social-engineering intent from the running transcript. Return JSON:
{"intent":0-1 overall scam/extortion likelihood,"urgency":0-1,"coercion":0-1,"financial_request":0-1,"impersonation":0-1,
"tactics":["short labels, e.g. fake emergency, secrecy demand, OTP request, authority impersonation"],
"reason":"one plain-English sentence","urls":["any website mentioned, normalised to https://domain/path; convert spoken 'dot' and 'slash'"]}
Benign calls (appointments, family chat, assistive speech apps) must score low even if the voice sounds synthetic.`,
  `Running transcript:\n"""${transcript}"""`,
);

/** 6. Evidence Extractor: police-useful facts from what the scammer said. */
export async function extractEvidence(text: string): Promise<Evidence[]> {
  const r = await chatJson<{ evidence?: Evidence[] }>(
    'Extract evidence useful to police from a scammer\'s words. Return JSON {"evidence":[{"type":"claimed_name|claimed_agency|badge_or_case_number|phone_number|bank_account|payment_method|website_or_app|amount_requested|threat","value":"..."}]}. Empty list if none.',
    text,
  );
  return Array.isArray(r.evidence) ? r.evidence : [];
}

export const decoyPrompt = readFileSync(new URL('../../prompts/decoy.md', import.meta.url), 'utf8')
  .replace(/Every time they reveal one of these, call log_evidence\([^)]*\) right away\./, 'Keep asking them to send or repeat any link, account or number.')
  + '\n\nReply with ONLY what Auntie says out loud: 1 to 2 short sentences, no stage directions.';

export type Turn = { role: 'scammer' | 'auntie'; text: string };
const toMessages = (h: Turn[]) => h.map((t) => ({ role: t.role === 'scammer' ? 'user' as const : 'assistant' as const, content: t.text }));

/** 5b. Decoy Auntie backup brain (primary brain runs on Nosana). */
export async function auntieReply(history: Turn[]): Promise<string> {
  const r = await client().chat.completions.create({
    model: chatModel(), temperature: 0.8, max_tokens: 90,
    messages: [{ role: 'system', content: decoyPrompt }, ...toMessages(history)],
  });
  return stripThink(r.choices[0]?.message?.content || '');
}

export interface PageVerdict { verdict: 'phishing' | 'suspicious' | 'benign'; confidence: number; brand: string; asks_for: string[]; reason: string }

/** 7b. Screenshot reader: Qwen VL looks at what the scammer's link actually shows. */
export async function readScreenshot(png: Buffer, findings: unknown): Promise<PageVerdict> {
  const r = await visionClient().chat.completions.create({
    model: vlModel(), temperature: 0.1,
    messages: [{ role: 'user', content: [
      { type: 'image_url', image_url: { url: `data:image/png;base64,${png.toString('base64')}` } },
      { type: 'text', text: `This screenshot was captured inside an isolated sandbox after opening a link a phone scammer sent to an elderly victim. Technical findings: ${JSON.stringify(findings)}.
Return ONLY JSON: {"verdict":"phishing|suspicious|benign","confidence":0-1,"brand":"brand being impersonated or none","asks_for":["what the page asks the victim to enter"],"reason":"one sentence"}` },
    ] as any }],
  });
  const text = stripThink(r.choices[0]?.message?.content || '{}');
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

/** 8. Report Writer: police-ready evidence pack in Markdown. */
export async function writeReport(caseData: unknown): Promise<string> {
  const r = await client().chat.completions.create({
    model: chatModel(), temperature: 0.2,
    messages: [
      { role: 'system', content: 'You write concise, factual scam incident reports for the Singapore Police Force (police.gov.sg e-report style). Use Markdown with sections: Summary, Timeline, Scammer identifiers, Digital evidence (include sandbox IDs and SHA-256 hashes exactly as given), Detection signals, Recommended next steps. Never invent facts.' },
      { role: 'user', content: JSON.stringify(caseData) },
    ],
  });
  return stripThink(r.choices[0]?.message?.content || '');
}

/** Qwen TTS: text -> WAV bytes (used by setup for the scammer clips and live for Auntie). */
export async function tts(text: string, voice: string): Promise<Buffer> {
  const r = await fetch(`${cfg.qwenNative}/services/aigc/multimodal-generation/generation`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.qwenKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: cfg.qwenTtsModel, input: { text, voice, language_type: 'English' } }),
  });
  const j: any = await r.json();
  const url = j?.output?.audio?.url;
  if (!r.ok || !url) throw new Error(`Qwen TTS failed: ${j?.message || r.status}`);
  const audio = await fetch(url);
  return Buffer.from(await audio.arrayBuffer());
}
