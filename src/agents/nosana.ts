/**
 * Nosana: one decentralised-GPU job running the Ollama template with an open-weights Qwen model.
 * Screening every window of every call, and keeping scammers busy for many minutes, must cost
 * almost nothing, so both run here; Qwen Cloud only handles the hard cases.
 */
import { cfg } from '../config.ts';
import { decoyPrompt, type Turn } from './qwen.ts';

export const nosanaEnabled = () => !!cfg.nosanaUrl;

async function ollamaChat(messages: { role: string; content: string }[], json: boolean): Promise<string> {
  const r = await fetch(`${cfg.nosanaUrl}/api/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: cfg.nosanaModel, messages, stream: false, think: false, ...(json ? { format: 'json' } : {}), options: { temperature: json ? 0 : 0.8 } }),
  });
  if (!r.ok) throw new Error(`Nosana HTTP ${r.status}`);
  const j: any = await r.json();
  return String(j?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

export interface ScreenResult { score: number; label: string }

/** 3. Screener: fast first-pass scam score for one window. */
export async function screen(text: string): Promise<ScreenResult> {
  const out = JSON.parse(await ollamaChat([
    { role: 'system', content: 'You screen phone-call snippets for scams targeting elderly people. Reply JSON only: {"score":0-1 probability this is a scam,"label":"scam|suspicious|normal"}' },
    { role: 'user', content: text },
  ], true) || '{}');
  return { score: Math.max(0, Math.min(1, Number(out.score) || 0)), label: String(out.label || 'normal') };
}

/** 5a. Decoy Auntie brain: keeps the scammer talking. */
export async function auntieBrain(history: Turn[]): Promise<string> {
  const text = await ollamaChat([
    { role: 'system', content: decoyPrompt },
    ...history.map((t) => ({ role: t.role === 'scammer' ? 'user' : 'assistant', content: t.text })),
  ], false);
  if (!text) throw new Error('empty reply');
  return text;
}
