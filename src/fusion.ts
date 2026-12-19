/**
 * Fusion engine with the AAC safeguard. Intent decides WHETHER to act; a synthetic voice or a
 * phishing link only decides HOW HARD. A synthetic voice alone never triggers a lockdown, so
 * people who speak through assistive (AAC) speech devices are never locked out.
 */
export type Decision = 'SAFE' | 'WARNING' | 'LOCKDOWN';
export interface Signals {
  qwenIntent?: number | null;   // Qwen Cloud intent analyst, 0..1
  screener?: number | null;     // Nosana first-pass screener, 0..1
  synthetic?: number | null;    // Daytona deepfake detector, 0..1
  link?: 'phishing' | 'suspicious' | 'benign' | null; // Daytona Evidence Lab verdict
}
export interface FusionResult { decision: Decision; risk: number; intent: number; aacSafeguard: boolean; reasons: string[] }

const num = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : null);

export function fuse(s: Signals): FusionResult {
  const q = num(s.qwenIntent), n = num(s.screener);
  const I = q !== null && n !== null ? 0.75 * q + 0.25 * n : (q ?? n ?? 0);
  const S = num(s.synthetic) ?? 0;
  const L = s.link === 'phishing' ? 1 : s.link === 'suspicious' ? 0.5 : 0;
  const risk = Math.round(100 * Math.max(I, 0.6 * I + 0.25 * S + 0.15 * L));
  const reasons: string[] = [];
  const pct = (x: number) => `${Math.round(x * 100)}%`;

  if (I >= 0.7 && (S >= 0.7 || L === 1)) {
    reasons.push(`Coercive money demand (intent ${pct(I)}).`);
    if (S >= 0.7) reasons.push(`Voice is likely AI-generated (${pct(S)} synthetic).`);
    if (L === 1) reasons.push('Caller pushed a phishing link (confirmed in the Daytona sandbox).');
    return { decision: 'LOCKDOWN', risk, intent: I, aacSafeguard: false, reasons };
  }
  if (I >= 0.6) {
    reasons.push(`Caller is pressuring for money (intent ${pct(I)}). Hang up and call back on a number you trust.`);
    return { decision: 'WARNING', risk, intent: I, aacSafeguard: false, reasons };
  }
  if (S >= 0.7 && I < 0.4) {
    reasons.push(`Synthetic voice (${pct(S)}) but harmless intent (${pct(I)}): could be an assistive speech device. No action.`);
    return { decision: 'SAFE', risk, intent: I, aacSafeguard: true, reasons };
  }
  reasons.push('No coercion detected so far. Monitoring.');
  return { decision: 'SAFE', risk, intent: I, aacSafeguard: false, reasons };
}
