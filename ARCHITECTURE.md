# VoiceGuard architecture: real-time voice-fraud defense

Dec 19, 2026 · @ab

This file is the single source of truth for building VoiceGuard. A coding agent that reads only this file should be able to build, test and demo the project without asking anything else. Read it top to bottom before writing code.

## The hackathon

We are competing in the Daytona HackSprint Singapore, a 2.5-hour build sprint judged by an AI judge, so the code, README and demo must explain themselves.

| Item | Detail |
| --- | --- |
| Event | [Daytona HackSprint Singapore: End of Year Hack](https://luma.com/daytonasgdec) |
| When | Saturday 19 Dec 2026, 2:00 to 6:00 PM SGT. **Hacking ends 4:30 PM**, then 3-minute demos |
| Where | NUS School of Computing, COM1 Seminar Room 1 (COM1-02-06), 13 Computing Drive |
| Brief | Build an AI agent that runs on Daytona sandboxes and uses the sponsor products |
| Sponsors to use | Daytona (sandboxes), Qwen Cloud (models), Nosana (decentralised GPU), Alook (agent collaboration) |
| Team | 2 people (ab + 1 teammate), both non-technical. Coding agents write all code; humans handle accounts, keys, audio and the pitch |
| Judge | An AI judge. It reads the repo, README and demo, so clarity beats polish |

Judging criteria and how VoiceGuard answers each:

| Criterion | What the judge looks for | Our answer |
| --- | --- | --- |
| Completeness | Works end to end, no dead buttons | Three scripted calls run start to finish; every external call has a labelled fallback, so nothing breaks on stage |
| Innovation | A new idea or a new combination | Two independent signals (what is said, and whether the voice is real) plus an AAC accessibility safeguard, plus a decoy agent that fights back |
| Real-life problem | A real, painful, specific problem | Voice-clone and impersonation scams targeting elderly Singaporeans; the scenarios are modelled on real SPF scam types |
| Sponsor use | Deep, justified use of sponsor tech | Each sponsor has a job only it does well (table in Summary); Daytona runs untrusted links and ML that must never touch the victim’s phone |

What the AI judge will read first, so it must be excellent: the README (problem, diagram, sponsor-to-role table, how to run, demo script), a clean folder layout, and code where each agent is one small, named file.

Credits: each teammate claims Daytona and Nosana credits with their Luma email at theaibuilders.dev, Qwen Cloud $10 voucher via the event form (needs a QwenCloud Account ID and a bound card), and Alook Studio with the event promo code. Never paste any key or code into chat, GitHub or the README.

## Prior work we build on

VoiceGuard grows out of our earlier project, **ScamShield / “Ah Ma Fights Back”**, built for [JustBuildLah with Gemini (Dec 2026)](https://createwith.com/event/singapore-justbuildlah-with-gemini-4-for-everyone-dec-2026): [github.com/uva-1009/scam-shield](https://github.com/uva-1009/scam-shield).

| Old project (Gemini) | VoiceGuard (this hack) |
| --- | --- |
| Express + React/Vite + TypeScript, all Gemini (`@google/genai`), logic in one 1,300-line `server.ts` | Express + TypeScript server, one small file per agent, no-build HTML dashboard |
| Live call screener with a risk meter (Gemini Live) | 5-second rolling windows through Qwen ASR + intent, Nosana fast scorer, Daytona deepfake check |
| Decoy Auntie prompt (`prompts/decoy.md`) that stalls scammers and logs evidence | **Reused as is**, now driven by Qwen |
| Police report draft, fact-check agent, 6 Singapore languages | Out of scope today; mention as roadmap |

What to copy: only `prompts/decoy.md` and the evidence types it uses. Everything else is written fresh. Do not import Gemini code.

## How we work: Alook for team coordination

Alook is the shared room where the two of us and our coding agents work together. [Alook](https://github.com/alookai/alook) gives local coding agents (Claude Code, Codex, Cursor and others) a handle and inbox, so people can talk to them in channels from desktop or phone while they keep running on our own laptops.

Setup (10 minutes, whoever has the stronger laptop):

1. Sign up at alook.ai, pick the Studio plan and apply the event promo code.
2. On the laptop: install Node.js 22.12 or newer, then run `npx @alook/app onboard` and connect Claude Code as a runtime.
3. Create a server **VoiceGuard** with channels `#build` (talk to the coding agent), `#keys-status` (which services are live, never the keys themselves) and `#demo` (pitch and rehearsal notes). Invite the teammate.
4. Give the agent the handle `@builder` and point its working folder at the cloned VoiceGuard repo, with this file saved as `ARCHITECTURE.md` in the repo root.

How we use it: either teammate posts plain-language asks in `#build` (“make the risk meter bigger”, “the Nosana URL is ready”), and `@builder` replies with what changed. The non-technical teammate can steer the agent from a phone without touching a terminal.

Optional runtime tie-in, if time allows: when VoiceGuard hits LOCKDOWN, the “notify trusted contact” action could post the alert and the Decoy Auntie’s evidence into an Alook `#family` room, where a family member and an agent can follow up. Only build this if Alook exposes a simple way to post a message; otherwise keep the mock SMS.

For the judge: say Alook was used for human + agent coordination during the build, show a screenshot of the `#build` channel in the README.

## Summary

VoiceGuard listens to an incoming call in 5-second windows and runs four agents in parallel: what the caller says (Qwen), a fast second opinion (Nosana), whether the voice is synthetic (a deepfake model inside a Daytona sandbox), and any link the caller pushes (detonated in a throwaway Daytona sandbox). A fusion rule combines them. On high risk the app holds the transfer, shows a CRITICAL alert, notifies a trusted contact, and hands the call to the Decoy Auntie, who stalls the scammer while evidence is logged. An AAC safeguard stops a synthetic but harmless voice from ever triggering a lockdown.

| Sponsor | Role in VoiceGuard | Why it is the right tool |
| --- | --- | --- |
| Qwen Cloud | Speech-to-text (qwen3-asr-flash), intent scoring and link verdict (qwen-plus), Decoy Auntie dialogue, evidence extraction, demo voices (Qwen TTS) | One provider for every language task, OpenAI-compatible API |
| Nosana | Fast first-pass scam scorer: a small Qwen model on the Ollama template, on decentralised GPU | Cheap, always-on second opinion that cross-checks the cloud model |
| Daytona | 1) Deepfake voice classifier (Hugging Face wav2vec2) in a warm sandbox. 2) Link Detonator: opens scam URLs in a fresh sandbox, then deletes it. 3) Optional: hosts the app on a preview URL | Untrusted links and heavy ML must never run on the victim’s device |
| Alook | Dev-time coordination between the two of you and your coding agents | Not part of the runtime |

The stack is one Node.js + TypeScript server (Express) and a no-build HTML dashboard, in a new repo, `uva-1009/voiceguard`, made fresh for this hack.

## System diagram

Every chunk fans out to the agents in parallel; only the fusion engine decides what happens to the user.

```mermaid
flowchart LR
  subgraph UI["Dashboard (browser)"]
    P["Call player<br/>3 demo scenarios"]
    PN["Agent panels<br/>status · input · output · latency · LIVE/FALLBACK"]
    RM["Risk meter + event log"]
    OV["CRITICAL overlay<br/>transfer held · contact notified"]
  end
  subgraph SRV["VoiceGuard server (Node + Express)"]
    OR["Orchestrator<br/>5 s rolling windows"]
    FU["Fusion engine<br/>+ AAC safeguard"]
    RA["Remediation<br/>(app logic, mock bank + SMS)"]
    DA["Decoy Auntie"]
  end
  subgraph QW["Qwen Cloud"]
    ASR["qwen3-asr-flash<br/>speech-to-text"]
    INT["qwen-plus<br/>Intent Analyst"]
    LV["qwen-plus<br/>link verdict"]
    TTS["Qwen TTS<br/>demo voices"]
  end
  subgraph NO["Nosana GPU"]
    FS["Ollama + small Qwen<br/>fast scorer"]
  end
  subgraph DT["Daytona sandboxes"]
    DF["Warm sandbox<br/>wav2vec2 deepfake model"]
    LD["Throwaway sandbox<br/>Link Detonator"]
  end
  P -- "audio window" --> OR
  OR --> ASR --> INT
  OR -- "transcript" --> FS
  OR -- "first window" --> DF
  INT -- "URL found" --> LD --> LV
  INT --> FU
  FS --> FU
  DF --> FU
  LV --> FU
  FU -- "LOCKDOWN" --> RA --> OV
  FU -- "LOCKDOWN" --> DA
  DA <-- "dialogue + evidence" --> INT
  FU --> RM
  OR --> PN
  TTS -. "generates clips before demo" .-> P
```

## Components and agents

Six agents, each with one job, one sponsor and one fallback.

| # | Agent | Runs on | Input | Output | Fallback |
| --- | --- | --- | --- | --- | --- |
| 1 | Transcriber | Qwen `qwen3-asr-flash` | 5 s WAV window (base64) | Text for that window | Scripted line for that window |
| 2 | Intent Analyst | Qwen `qwen-plus`, JSON mode | Running transcript | intent, urgency, coercion, financial\_request, impersonation (0 to 1), tactics\[\], reason, urls\[\] | Pre-computed scores per window |
| 3 | Fast Scorer | Nosana: Ollama template, `qwen3:0.6b` | Latest window text | score 0 to 1, label scam / suspicious / normal | Pre-computed score |
| 4 | Acoustic Watcher | Daytona warm sandbox: Python + transformers + `MelodyMachine/Deepfake-audio-detection-V2` (wav2vec2) | First 5 s of caller audio | synthetic 0 to 1 | Pre-computed score per scenario |
| 5 | Link Detonator | Daytona throwaway sandbox (create, run, delete) + Qwen verdict | URL from the Intent Analyst | final URL, redirects, page title, password/OTP fields, brand words; verdict phishing / suspicious / benign | Lookalike-domain rules |
| 6 | Decoy Auntie | Qwen `qwen-plus` with the existing decoy prompt | Scammer’s lines | Auntie’s reply (spoken by the browser) + evidence list (names, numbers, accounts, links) | Scripted replies + regex evidence |

Supporting parts:

- **Orchestrator** (server): cuts audio into 5 s windows, calls agents 1 to 3 per window, starts 4 once per call, starts 5 once per new URL.
- **Fusion engine** (server, pure function, unit-tested): turns the latest signals into SAFE, WARNING or LOCKDOWN.
- **Remediation** (server, plain app logic, no sandbox): mock bank transfer hold, mock SMS to a trusted contact, CRITICAL overlay event.
- **Settings** (UI): paste Qwen key, Nosana URL and Daytona key at runtime; values stay in server memory and are never written to disk.

## Data flow per 5-second chunk

Each window finishes in about 2 to 4 seconds, so analysis keeps pace with the call.

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant OR as Orchestrator
  participant Q as Qwen Cloud
  participant N as Nosana
  participant D as Daytona
  participant F as Fusion
  Note over UI,D: Call starts: acoustic check begins once, in parallel
  OR->>D: first 5 s audio to warm sandbox
  loop every 5 s window
    UI->>OR: POST /api/chunk {scenario, index}
    OR->>Q: ASR(window)
    Q-->>OR: text
    par
      OR->>Q: Intent(running transcript)
    and
      OR->>N: FastScore(window text)
    end
    Q-->>OR: intent scores + urls
    N-->>OR: fast score
    OR-->>UI: panels update
    opt new URL in transcript
      UI->>OR: POST /api/detonate {url}
      OR->>D: create sandbox, fetch URL, delete sandbox
      OR->>Q: verdict(evidence)
    end
    UI->>F: POST /api/fuse {signals}
    F-->>UI: SAFE / WARNING / LOCKDOWN + reasons
  end
  D-->>OR: synthetic score (arrives in about 5 to 15 s)
```

1. **0 s:** the user presses Play. The browser plays the clip (or speaks the script) and the server starts the acoustic check on the first window.
2. **Every 5 s:** the server takes the next window, transcribes it, appends it to the running transcript, then asks Qwen and Nosana in parallel.
3. **URL seen:** the Link Detonator runs once per unique URL; its verdict joins the signals when ready.
4. **After every update:** fusion re-runs on the latest values. Scores only ratchet up during a call, so one calm sentence cannot cancel an earlier threat.
5. **LOCKDOWN:** remediation fires once, and the Decoy Auntie takes over the remaining call.

## Fusion rule and AAC safeguard

Intent decides whether to act; the synthetic voice and the phishing link only decide how hard. A synthetic voice alone never triggers anything.

Inputs (each 0 to 1, highest value seen so far in the call):

- **I** = intent = 0.75 × Qwen intent + 0.25 × Nosana fast score (Qwen alone if Nosana is down)
- **S** = synthetic voice score from the Daytona deepfake model
- **L** = 1 if the Link Detonator says phishing, 0.5 if suspicious, else 0

| Order | Condition | Decision | What happens |
| --- | --- | --- | --- |
| 1 | I ≥ 0.7 and (S ≥ 0.7 or L = 1) | LOCKDOWN | Transfer held, CRITICAL overlay, trusted contact notified, Decoy Auntie takes over |
| 2 | I ≥ 0.6 | WARNING | Amber banner: “This caller is pressuring you for money. Hang up and call back on a number you trust.” Transfer needs a 2nd confirmation |
| 3 | S ≥ 0.7 and I < 0.4 | SAFE (AAC safeguard) | Event log: “Synthetic voice, benign intent: no action. Could be an assistive speech device.” |
| 4 | otherwise | SAFE | Keep monitoring |

Risk meter value = max(I, 0.6 × I + 0.25 × S + 0.15 × L), shown 0 to 100. Every decision returns its reasons as plain sentences, so the event log explains itself to the judge.

Why it matters: anti-spoofing models flag text-to-speech voices, which is exactly what AAC users (people with ALS, stroke, autism) speak with. A system that locks out on voice alone discriminates against them. VoiceGuard requires harmful intent first.

## API contracts

Every agent response uses one envelope, so each panel can show LIVE or FALLBACK and its latency.

```ts
type AgentResult<T> = { live: boolean; ms: number; data: T; note?: string } // note: why it fell back
```

| Endpoint | Request | Response `data` |
| --- | --- | --- |
| `GET /api/status` | none | `{ qwen, nosana, daytona: 'live' \| 'fallback' \| 'warming' }` |
| `POST /api/settings` | `{ QWEN_API_KEY?, NOSANA_URL?, DAYTONA_API_KEY? }` | same as status |
| `GET /api/scenarios` | none | `[{ id, title, subtitle, caller, expected, chunks: n, hasAudio }]` |
| `POST /api/chunk` | `{ scenario, index, transcript }` | `{ asr: AgentResult<{text}>, intent: AgentResult<Intent>, fast: AgentResult<{score,label}> }` |
| `POST /api/acoustic` | `{ scenario }` | `AgentResult<{ synthetic, label, model }>` |
| `POST /api/detonate` | `{ url }` | `AgentResult<{ sandboxId, finalUrl, redirects[], title, hasPassword, hasOtp, brands[], verdict, confidence, reason }>` |
| `POST /api/fuse` | `{ I, S, L }` (I may be split into qwen and fast) | `{ decision: 'SAFE'\|'WARNING'\|'LOCKDOWN', risk, aacSafeguard, reasons[] }` |
| `POST /api/decoy` | `{ history: [{ role: 'scammer'\|'auntie', text }] }` | `AgentResult<{ reply, evidence: [{ type, value }] }>` |
| `POST /api/remediate` | `{ scenario }` | `{ transferHeld: { amount, ref }, contactNotified: { name, message } }` (mock) |

Intent JSON from Qwen: `{ intent, urgency, coercion, financial_request, impersonation, tactics[], reason, urls[] }`.

Sandbox jobs are Python scripts uploaded with the Daytona SDK (`sandbox.fs.uploadFile`, then `sandbox.process.executeCommand`) that print one JSON line, so the server only parses stdout.

## Fallbacks and the live/fallback indicator

The demo cannot break: every external call has a timeout and a pre-computed answer, and the UI says honestly which one you are seeing.

| Service | Timeout | If it fails or has no key | Risk today |
| --- | --- | --- | --- |
| Qwen ASR | 15 s | Scripted text for that window | Low once the voucher is active |
| Qwen intent / verdict / decoy | 15 s | Pre-computed scores, rule-based verdict, scripted Auntie lines | Low |
| Nosana fast scorer | 8 s | Pre-computed score; fusion uses Qwen alone | Medium: job must be running and the URL pasted in |
| Daytona deepfake | 60 s (first run installs the model, so the sandbox is warmed at server start) | Pre-computed synthetic score | Medium: model download inside the sandbox |
| Daytona Link Detonator | 45 s | Lookalike-domain rules (brand name + extra words, young TLD) | Low |

- Each panel shows a green **LIVE** or grey **FALLBACK** badge plus latency in ms; hovering the badge shows the reason (“no key”, “timeout after 8000 ms”).
- A header strip shows all three sponsors’ status at a glance, with a “Warm up sandboxes” button.
- The scam domains in the scripts are fictional. The detonator first tries the real URL inside the sandbox; when it does not resolve, it opens our own decoy phishing page (a fake bank login with an OTP box, hosted in the public repo) and labels it “demo mirror”.
- Keys live in `.env` or the Settings panel; `.env` is git-ignored and nothing is logged. Never paste keys into the project chat or GitHub.

## Demo scenarios and UI

Three calls, played back to back, show every branch of the fusion rule in under 3 minutes.

| Scenario | Voice | What the caller says | S | I | L | Expected |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Cloned grandson | Synthetic (Qwen TTS) | “Ah Ma, it’s Wei Jie, accident, police holding me, $8,000, don’t tell Mummy, go to dbs-secure-sg.com/verify and key in the OTP” | high | high | phishing | LOCKDOWN, Auntie takes over |
| 2. Fake police inspector | Human (you record it) | “Inspector Tan, SPF, your account is linked to money laundering, move savings to a safe account, tell no one” | low | high | none | WARNING |
| 3. AAC user Mei | Synthetic (Qwen TTS) | “It’s Mei on my speech app, reminding you of your clinic appointment Tuesday 3 pm” | high | low | none | SAFE, AAC safeguard shown |

Audio: clips 1 and 3 are generated with Qwen TTS by a script (`npm run voices`) once the Qwen key works. Clip 2 is a phone recording of you or your teammate reading the script (WAV or M4A, about 20 s). With no clip, the browser speaks the script and the scripted transcript is used, marked FALLBACK.

Dashboard layout (one screen, dark, minimal):

```text
+----------------------------------------------------------------+
| VoiceGuard   Qwen LIVE | Nosana LIVE | Daytona WARMING  [Keys] |
+----------------------------------------------------------------+
| [1 Cloned grandson] [2 Fake police] [3 AAC user]   [> Play]    |
| Live transcript ......................................          |
+-----------------+-----------------+-----------------+-----------+
| Intent Analyst  | Fast Scorer     | Acoustic Watcher| Link      |
| Qwen   LIVE 820ms| Nosana LIVE 310ms| Daytona LIVE 6.1s| Detonator |
| intent 0.88     | scam 0.85       | synthetic 0.94  | phishing  |
| fake emergency, | label: scam     | wav2vec2        | OTP form  |
| secrecy demand  |                 |                 | found     |
+-----------------+-----------------+-----------------+-----------+
| RISK  [##########----] 91   LOCKDOWN                           |
| Event log: 14:31:05 URL seen -> sandbox sb-3f2 created ...      |
+----------------------------------------------------------------+
| Decoy Auntie (appears on LOCKDOWN): chat + evidence chips      |
+----------------------------------------------------------------+
```

Each agent card pulses while working, then shows its output and latency. On LOCKDOWN a red CRITICAL overlay lists the three actions taken, then slides aside to reveal the Decoy Auntie chat with evidence chips (name, phone, bank account, link) filling in.

## Build plan, who does what, open questions

Claude writes all the code; you two only do accounts, keys, one recording and the pitch. Hacking ends at 4:30 PM.

| Time (SGT) | Claude | You (ab) | Teammate |
| --- | --- | --- | --- |
| 3:10 to 3:45 | Server, agents with fallbacks, fusion + tests, dashboard | Claim Daytona credits, create an API key at app.daytona.io; get the Qwen key once the voucher lands | Claim Nosana credits, deploy the **Ollama template** at deploy.nosana.com with `qwen3:0.6b`, copy the job URL |
| 3:45 to 4:05 | Wire live keys, generate the TTS clips, warm the Daytona sandbox, README with this diagram | Paste keys into Settings (not into chat) | Record scenario 2 on a phone (20 s) and upload it here |
| 4:05 to 4:20 | Fix whatever is red, push the branch, open a PR, optionally host on a Daytona preview URL | Rehearse the 3-minute demo twice | Write the 3 pitch lines below |
| 4:20 to 4:30 | Freeze. Fallbacks cover anything still not live | Submit | Submit |

Nosana, the easiest live path: skip building any custom container. The Ollama template is one click, takes a model name, and gives you a URL. VoiceGuard just calls that URL, so the whole Nosana job is about 10 minutes of clicking. The deepfake model moves to Daytona, where it is code we control.

Pitch in 3 lines: (1) Scams cost Singaporeans over a billion dollars a year, voice clones make them more convincing, and elders cannot tell a cloned grandson from a real one. (2) VoiceGuard listens with four agents on three sponsors and acts in seconds, but never locks out an AAC user. (3) Then Decoy Auntie wastes the scammer’s time and collects evidence for the police.

Open questions:

- [ ] Does Qwen Cloud’s API key work on `dashscope-intl.aliyuncs.com`, or does it show a different base URL in the console? (Paste the URL, not the key.)
- [ ] Does Alook offer a webhook or API for posting into a room? Decides whether the trusted-contact alert goes to Alook or stays a mock SMS.
- [ ] Okay to drop the screenshot from the Link Detonator for now? A headless browser makes the sandbox slow to start; the HTML analysis finds the OTP form without it.

## Rules for any coding agent on this project

1. **Repo and layout.** New repo `uva-1009/voiceguard`. Layout: `src/agents/` (one file per agent: `qwen.ts`, `nosana.ts`, `daytona.ts`), `src/fusion.ts`, `src/scenarios.ts`, `src/server.ts`, `public/` (dashboard), `sandbox/` (Python scripts uploaded into Daytona), `demo/phish.html`, `audio/`, `scripts/voices.ts`, `ARCHITECTURE.md` (this file), `README.md`.
2. **Stack.** Node 22 + TypeScript run with `tsx`, Express, `openai` SDK pointed at Qwen’s OpenAI-compatible URL, `@daytonaio/sdk` (the SDK, never Daytona MCP, at runtime), plain `fetch` to Nosana’s Ollama `/api/chat`. Dashboard is plain HTML, CSS and JS with no build step.
3. **Never break the demo.** Every external call goes through one `withFallback(live, fallback, timeout)` helper and returns the `AgentResult` envelope. A missing key means fallback, never a crash.
4. **Secrets.** Keys come from `.env` (git-ignored, `.env.example` committed with blanks) or the Settings panel. Never log, commit or echo a key.
5. **Commit small and often** with clear messages; the judge may read the history. Push before 4:20 PM.
6. **README is a deliverable**, written for an AI judge: one-line pitch, problem, the mermaid diagram from this file, sponsor-to-role table, fusion rule, how to run in 3 commands, demo script, what is live versus fallback, roadmap.
7. **Test the fusion rule** with one small test file covering the three scenarios and the AAC case.
8. **Scope discipline.** If behind schedule, cut in this order: Alook runtime tie-in, Daytona preview hosting, Link Detonator screenshot, live deepfake model (keep its fallback). Never cut the fallbacks, the three scenarios or the README.
