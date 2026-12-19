/**
 * Runtime configuration + the fallback helper every agent uses.
 * Keys come from .env or the in-app Settings panel (kept in memory only, never logged).
 */
import 'dotenv/config';

export const cfg = {
  qwenKey: process.env.QWEN_API_KEY || '',
  qwenBase: process.env.QWEN_BASE_URL || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
  qwenNative: process.env.QWEN_NATIVE_URL || 'https://dashscope-intl.aliyuncs.com/api/v1',
  qwenChatModel: process.env.QWEN_CHAT_MODEL || 'qwen-plus',
  qwenAsrModel: process.env.QWEN_ASR_MODEL || 'qwen3-asr-flash',
  qwenVlModel: process.env.QWEN_VL_MODEL || 'qwen-vl-max',
  qwenTtsModel: process.env.QWEN_TTS_MODEL || 'qwen3-tts-flash',
  scammerVoice: process.env.QWEN_SCAMMER_VOICE || 'Ethan',
  auntieVoice: process.env.QWEN_AUNTIE_VOICE || 'Cherry',
  nosanaUrl: (process.env.NOSANA_URL || 'https://ScUYZqsHMP5ApmaAVeLn2Gaj18XUPVWJkiM55x3uuQkA.node.k8s.prd.nos.ci').replace(/\/+$/, ''),
  nosanaModel: process.env.NOSANA_MODEL || 'qwen3.8:27b',
  daytonaKey: process.env.DAYTONA_API_KEY || '',
  labSnapshot: process.env.DAYTONA_LAB_SNAPSHOT || 'voiceguard-lab',
  port: Number(process.env.PORT || 3000),
};

const settable: Record<string, keyof typeof cfg> = {
  QWEN_API_KEY: 'qwenKey', QWEN_BASE_URL: 'qwenBase', QWEN_CHAT_MODEL: 'qwenChatModel',
  NOSANA_URL: 'nosanaUrl', NOSANA_MODEL: 'nosanaModel', DAYTONA_API_KEY: 'daytonaKey',
};

export function updateConfig(body: Record<string, unknown>) {
  for (const [k, field] of Object.entries(settable)) {
    const v = body?.[k];
    if (typeof v === 'string' && v.trim()) (cfg as any)[field] = v.trim().replace(/\/+$/, '');
  }
}

/** Every agent result uses this envelope so the UI can show LIVE vs FALLBACK and latency. */
export interface AgentResult<T> { live: boolean; ms: number; data: T; note?: string }

export async function withFallback<T>(
  label: string, enabled: boolean, live: () => Promise<T>, fallback: () => T, timeoutMs = 15000,
): Promise<AgentResult<T>> {
  const t0 = Date.now();
  if (!enabled) return { live: false, ms: 0, data: fallback(), note: 'fallback: not configured' };
  let timer: NodeJS.Timeout | undefined;
  try {
    const data = await Promise.race([
      live(),
      new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error(`timeout after ${timeoutMs} ms`)), timeoutMs); }),
    ]);
    return { live: true, ms: Date.now() - t0, data };
  } catch (e: any) {
    const msg = String(e?.message || e).slice(0, 160);
    console.warn(`[${label}] live call failed, using fallback: ${msg}`);
    return { live: false, ms: Date.now() - t0, data: fallback(), note: `fallback: ${msg}` };
  } finally {
    clearTimeout(timer);
  }
}
