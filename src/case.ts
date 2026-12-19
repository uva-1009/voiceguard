/** Case manager: one case per call. Holds the evidence log and writes the evidence pack to cases/<id>/. */
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Evidence } from './scenario.ts';
import type { Turn } from './agents/qwen.ts';

export interface CaseEvent { t: string; who: string; text: string }
export interface Case {
  id: string; startedAt: string; transcript: string[]; signals: Record<string, any>;
  decision: string; events: CaseEvent[]; chat: Turn[]; evidence: Evidence[]; lab: any[]; protect?: any;
}

const cases = new Map<string, Case>();
export const casesDir = new URL('../cases/', import.meta.url);

export function newCase(): Case {
  const now = new Date();
  const id = `VG-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${String(now.getTime()).slice(-5)}`;
  const c: Case = { id, startedAt: now.toISOString(), transcript: [], signals: {}, decision: 'SAFE', events: [], chat: [], evidence: [], lab: [] };
  cases.set(id, c);
  return c;
}

export const getCase = (id: string) => {
  const c = cases.get(id);
  if (!c) throw new Error(`unknown case ${id}`);
  return c;
};

export function log(c: Case, who: string, text: string) {
  c.events.push({ t: new Date().toISOString(), who, text });
}

export function addEvidence(c: Case, items: Evidence[]) {
  for (const e of items) {
    if (!e?.value) continue;
    const v = e.value.toLowerCase().replace(/^https?:\/\//, '');
    const dup = c.evidence.some((x) => { const w = x.value.toLowerCase().replace(/^https?:\/\//, ''); return x.type === e.type && (w.includes(v) || v.includes(w)); });
    if (!dup) c.evidence.push(e);
  }
}

export function saveFile(c: Case, name: string, data: string | Buffer) {
  const dir = new URL(`${c.id}/`, casesDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(name, dir), data);
  return `/cases/${c.id}/${name}`;
}
