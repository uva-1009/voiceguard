# VoiceGuard 🛡️📞

**A multi-agent phone guardian that catches AI voice-clone scams in seconds, protects the victim, then fights back to collect police-ready evidence.**

Built at the [Daytona HackSprint Singapore](https://luma.com/daytonasgdec) (19 Dec 2026) with **Daytona**, **Qwen Cloud**, **Nosana** and **Alook**.

## The problem

Scams cost Singaporeans over a billion dollars a year, and AI voice cloning makes the "grandchild in trouble" call almost impossible for an elderly person to detect. By the time family finds out, the money is gone and the scammer has moved on to the next victim.

## What VoiceGuard does

1. **Detect.** Every 5 seconds of the call, agents score *what is said* (Qwen Cloud), get a cheap second opinion (Qwen on Nosana GPU), and test *whether the voice is real* (wav2vec2 deepfake model in a Daytona sandbox).
2. **Protect.** On LOCKDOWN the pending S$8,000 transfer is held, a CRITICAL alert appears, and the family is alerted.
3. **Engage and collect.** The **Decoy Auntie** takes over the call and keeps the scammer talking, coaxing out links, bank accounts and phone numbers. Every link he sends is opened in a fresh **Daytona Evidence Lab** sandbox: headless Chromium screenshots it, every artifact is SHA-256 hashed, **Qwen VL** reads the page, and the sandbox is archived as a preserved record. The case closes as a police-ready **evidence pack**, which a **Guardian** agent in an Alook family room can explain.

**Accessibility safeguard:** a synthetic voice alone never triggers a lockdown. People who speak through AAC devices (ALS, stroke, autism) use synthetic voices too, so intent must be harmful first. See `src/fusion.ts` and its tests.

![VoiceGuard dashboard after a lockdown (fallback mode)](demo/dashboard.png)

## Architecture

```mermaid
flowchart TB
  subgraph UI["Dashboard (browser)"]
    CALL["Incoming call player"]
    PANELS["Agent panels: status, output, latency, LIVE or FALLBACK"]
    ALERT["CRITICAL overlay"]
    CASE["Case file: chat, evidence, screenshots, pack download"]
  end
  subgraph SRV["VoiceGuard server (Node + Express)"]
    ORCH["Orchestrator: 5 s windows"]
    FUSE["Fusion engine + AAC safeguard"]
    PROT["Protect: hold transfer, alert family"]
    CASEMGR["Case manager: evidence log"]
  end
  subgraph QW["Qwen Cloud"]
    ASR["qwen3-asr-flash: speech to text"]
    INTENT["qwen-plus: intent analyst"]
    VL["qwen-vl-max: screenshot reader"]
    TTS["qwen3-tts-flash: voices"]
    REPORT["qwen-plus: evidence report"]
  end
  subgraph NOS["Nosana GPU: Ollama + qwen3.8:27b"]
    SCREEN["Screener"]
    AUNTIE["Decoy Auntie brain"]
  end
  subgraph DAY["Daytona sandboxes"]
    DEEP["Deepfake Detector: wav2vec2"]
    LAB["Evidence Lab: one per case, headless Chromium"]
    SIM["Scam-site simulator: demo only"]
  end
  subgraph ALK["Alook"]
    FAM["Family room + Guardian agent"]
  end
  CALL -- "audio windows" --> ORCH
  ORCH --> ASR --> INTENT --> FUSE
  ORCH -- "window text" --> SCREEN --> FUSE
  ORCH -- "first 5 s" --> DEEP --> FUSE
  FUSE -- "LOCKDOWN" --> PROT --> ALERT
  PROT --> FAM
  FUSE -- "LOCKDOWN" --> AUNTIE
  AUNTIE -- "replies" --> TTS --> CALL
  AUNTIE -- "evidence: links, accounts, numbers" --> CASEMGR
  CASEMGR -- "each link" --> LAB
  LAB -- "opens" --> SIM
  LAB -- "screenshot" --> VL --> CASEMGR
  CASEMGR --> REPORT --> CASE
  REPORT --> FAM
  ORCH --> PANELS
```

## How each sponsor is used

| Sponsor | Role | Why it is the right tool |
| --- | --- | --- |
| **Daytona** | Evidence Lab (one sandbox per case: Chromium detonation, screenshot, hashes, archive), Deepfake Detector (warm ML sandbox), scam-site simulator for the demo (public preview URL) | Scam links are hostile code: they must run isolated and disposable, never on the victim's phone. A sandbox per case gives a clean chain of custody. Code: `src/agents/daytona.ts`, `sandbox/` |
| **Qwen Cloud** | `qwen3-asr-flash` speech-to-text, `qwen-plus` intent analyst + evidence extractor + report writer, `qwen-vl-max` reads the lab screenshot, `qwen3-tts-flash` voices | One provider for speech, language, vision and voice. Code: `src/agents/qwen.ts` |
| **Nosana** | Ollama template serving open-weights `qwen3.8:27b` on decentralised GPU: the per-window Screener and the Decoy Auntie's brain | Screening 100% of calls and keeping scammers busy for minutes must cost almost nothing. Code: `src/agents/nosana.ts` |
| **Alook** | Build time: humans + coding agents in one room (`#build`). Product: `#family` room where the Guardian agent answers from `cases/` | Alook is built for people and agents working together, exactly what a family responding to a scam needs. Agent brief: `cases/CLAUDE.md` |

## Fusion rule

| Condition | Decision |
| --- | --- |
| intent ≥ 0.7 and (synthetic ≥ 0.7 or phishing link confirmed) | **LOCKDOWN**: hold transfer, alert family, Decoy Auntie takes over |
| intent ≥ 0.6 | **WARNING**: "hang up and call back on a number you trust" |
| synthetic ≥ 0.7 and intent < 0.4 | **SAFE (AAC safeguard)**: no action |
| otherwise | SAFE, keep monitoring |

intent = 0.75 × Qwen + 0.25 × Nosana, using the highest value seen in the call. Tests: `npm test`.

## Run it (3 commands)

Requires Node.js 22+.

```bash
npm install
cp .env.example .env      # paste QWEN_API_KEY, DAYTONA_API_KEY, NOSANA_URL (all optional)
npm run setup && npm start  # then open http://localhost:3000
```

On Windows use `copy .env.example .env`. Keys can also be pasted in the dashboard's **Keys** panel (kept in memory only).

## Never breaks on stage: LIVE vs FALLBACK

Every external call goes through `withFallback()` in `src/config.ts` with a timeout and a pre-computed answer. Each panel shows a **LIVE** or **FALLBACK** badge, the latency, and the reason for any fallback. With no keys at all, the full demo still runs on scripted data and a pre-captured screenshot of the demo page.

## Demo script (3 minutes)

1. Press **Incoming call**. A synthetic "grandson" voice says he crashed his car, demands S$8,000, begs Ah Ma not to tell Mum, and pushes `dbs-secure-sg.com/verify`.
2. Intent, Screener and Deepfake panels fill. Fusion hits **LOCKDOWN** in about 20 seconds; the CRITICAL overlay shows the transfer held and family alerted.
3. Decoy Auntie stalls ("wait ah, I find my spectacles"). The scammer reveals the link, account 123-456789-0 and phone 9123 4567. Evidence chips fill in.
4. The Evidence Lab card shows the Daytona sandbox ID, the screenshot of the fake DBS page, Qwen VL's verdict and the SHA-256 hashes.
5. Press **Generate evidence pack** for the police-ready report, saved in `cases/<id>/` where the Alook Guardian can explain it to the family.

The scam domain is fictional. For the demo, the Daytona scam-site simulator serves `demo/phish.html` (clearly marked DEMO), so no real criminal site is touched.

## Repo layout

```text
src/server.ts          orchestrator + routes
src/fusion.ts          fusion engine + AAC safeguard (+ fusion.test.ts)
src/agents/qwen.ts     Qwen Cloud agents
src/agents/nosana.ts   Nosana screener + Auntie brain
src/agents/daytona.ts  Evidence Lab, Deepfake Detector, scam-site simulator
src/case.ts            case manager, evidence pack files
src/scenario.ts        the demo call + fallback values
sandbox/               Python that runs inside Daytona sandboxes
prompts/decoy.md       Decoy Auntie persona
public/                dashboard (no build step)
scripts/setup.ts       Qwen TTS voices + Daytona lab snapshot
cases/CLAUDE.md        Guardian agent brief for Alook
ARCHITECTURE.md        full design brief
```

## Prior work

The Decoy Auntie persona comes from our earlier project, [scam-shield ("Ah Ma Fights Back")](https://github.com/uva-1009/scam-shield), built on Gemini for JustBuildLah. VoiceGuard is a fresh rebuild on Qwen, Nosana, Daytona and Alook, adding deepfake detection, sandboxed link detonation and evidence packs.

## Roadmap

Live telco integration, Singapore languages (Mandarin, Hokkien, Cantonese, Malay, Tamil), APK detonation in the Evidence Lab, direct filing to the SPF e-report, and a family mobile app.
