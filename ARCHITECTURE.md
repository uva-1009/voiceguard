# VoiceGuard architecture: real-time voice-fraud defense

Dec 19, 2026 · @ab

This is the complete brief for VoiceGuard. Hand it to any coding agent: it holds the hackathon context, every credit and account, both repos, the architecture, the single demo, and the plan for our two-person team. Read it top to bottom before writing code.

## The idea and the one demo

VoiceGuard is a multi-agent phone guardian for elderly people. It catches an AI-cloned voice scam within seconds, protects the victim, and then fights back to collect police-ready evidence.

1. **Detect.** While the call plays, agents score what the caller says (Qwen Cloud), get a fast second opinion (Nosana), and test whether the voice is synthetic (a deepfake model in a Daytona sandbox).
2. **Protect.** When risk is high, the app holds the pending bank transfer, shows a CRITICAL alert, and alerts the family.
3. **Engage and collect.** The **Decoy Auntie** takes over the call and keeps the scammer talking. She coaxes out the phishing link, bank account and phone number. Every link is opened inside a per-case **Daytona Evidence Lab** sandbox, where it is screenshotted, read by Qwen’s vision model and fingerprinted (SHA-256). The case closes as a police-ready evidence pack, and the family can ask the **Guardian** agent about it in an Alook room.

**The one demo:** “Ah Ma, it’s Wei Jie.” A synthetic grandson voice says he was in an accident, demands $8,000, begs her not to tell Mum, and pushes a fake DBS link. VoiceGuard locks down in about 20 seconds. Auntie stalls the scammer for three turns, and the Evidence Lab returns a screenshot of the fake bank page. The demo ends on a downloadable evidence pack. It runs in under 3 minutes.

The accessibility safeguard stays in the product and the tests, but not in the demo. A synthetic voice with harmless intent, for example a person using an AAC speech device, is never locked out. The pitch mentions it in one line.

## The hackathon

An AI judge scores a 2.5-hour build. That means the README, the code and the demo must explain themselves.

| Item | Detail |
| --- | --- |
| Event | [Daytona HackSprint Singapore: End of Year Hack](https://luma.com/daytonasgdec) |
| When | Saturday 19 Dec 2026, 2:00 to 6:00 PM SGT. **Hacking ends 4:30 PM**, then 3-minute demos |
| Where | NUS School of Computing, COM1 Seminar Room 1 (COM1-02-06), 13 Computing Drive, Singapore |
| Brief | Build an AI agent that runs on Daytona sandboxes, using the sponsor products |
| Sponsors | Daytona (sandboxes), Qwen Cloud (models), Nosana (decentralised GPU), Alook (humans + agents collaboration) |
| Team | 2 people (ab + 1 teammate), solo to 6 allowed. Both are non-technical, so coding agents write all code. The humans handle accounts, keys and the pitch |
| Judge | An AI judge. It reads the repo, the README and the demo |

| Judging criterion | What wins it | How VoiceGuard answers |
| --- | --- | --- |
| Completeness | Works end to end, no dead buttons, no crash on stage | One polished demo path. Every external call has a labelled fallback, so the run cannot break |
| Innovation | A new idea or a new combination | Detect + protect + fight back in one loop. A decoy agent buys time while a sandbox gathers forensic evidence, plus the AAC safeguard |
| Real-life problem | Specific, painful, local | Impersonation and voice-clone scams aimed at elderly Singaporeans. Scam losses in Singapore exceed a billion dollars a year |
| Sponsor use | Deep and justified, not bolted on | Each sponsor has a job that only it fits (see Sponsors). Daytona is the core: untrusted links and ML never touch the victim’s phone |

What the AI judge reads first, so it must be excellent:

- A README with a one-line pitch, the problem, the mermaid diagram, a sponsor-to-role table, the fusion rule, 3-command setup, the demo script, live versus fallback, and the roadmap.
- A clean layout where each agent is one small, named file.
- A short commit history with clear messages.

## Credits and accounts

Every attendee can claim all four sponsors’ credits. Both of us should claim, so we have two sets as backup. Eligibility for Daytona and Nosana is the email registered on Luma for 19 Dec, one claim per email.

| Sponsor | What we get | How to claim | What VoiceGuard uses it for |
| --- | --- | --- | --- |
| Daytona | Free Daytona credits | [Claim page](https://www.theaibuilders.dev/20261219-singapore-credits/daytona): enter Luma email, copy the code, redeem at daytona.io. Then Dashboard, Keys, create an API key | Evidence Lab sandboxes, deepfake sandbox, optional app hosting |
| Nosana | 10 NOS GPU compute credits, valid until 28 Dec 2026 | [Claim page](https://www.theaibuilders.dev/20261219-singapore-credits/nosana): enter Luma email, copy the code, redeem at deploy.nosana.com | One GPU job running the Ollama template with a Qwen 3 model |
| Qwen Cloud | $10 USD voucher, issued 19 Dec at 2:00 PM SGT | Register at qwencloud.com. Find the Account ID (avatar, Account). Submit the [voucher form](https://survey.alibabacloud.com/uone/sg/survey/olk3IbdAl). Check it under Home, View free quota. Needs a credit card bound. Buy the Essential Token Plan ($10/month, 45,000 credits) so costs cannot run over | Speech-to-text, intent analysis, vision on screenshots, Auntie’s voice, evidence report |
| Alook | 1 month free Studio plan (10 agents, 5 machines) | Sign up at alook.ai, pick Studio, apply promo code ALOOKHACK26 | Team room for us and our coding agents, plus the family room with the Guardian agent |

Keys we will end up with, and where they go:

| Key | Who gets it | Where it goes |
| --- | --- | --- |
| `QWEN_API_KEY` | ab | `.env` or the app’s Settings panel |
| `DAYTONA_API_KEY` | ab | `.env` or Settings |
| `NOSANA_URL` (the job’s public URL, not a secret) | Teammate | `.env` or Settings |

Never paste a key into chat, GitHub, the README or Alook. If a key leaks, revoke it in that console and make a new one.

## Repos

We build in a fresh repo and copy only the Decoy Auntie prompt from our earlier project.

| Repo | What it is | Status |
| --- | --- | --- |
| [uva-1009/voiceguard](https://github.com/uva-1009/voiceguard) | **This hack.** All new code goes here, on `main`. This brief lives there as `ARCHITECTURE.md`, and `CLAUDE.md` / `AGENTS.md` point agents to it | Private. **Make it public before judging** (GitHub, Settings, Danger Zone) |
| [uva-1009/scam-shield](https://github.com/uva-1009/scam-shield) | Our earlier project, **“Ah Ma Fights Back”**, built for [JustBuildLah with Gemini (Dec 2026)](https://createwith.com/event/singapore-justbuildlah-with-gemini-4-for-everyone-dec-2026) | Public, reference only. Do not modify |

What the old project had, and what we do with it:

| In scam-shield (Gemini, Express + React/Vite + TS, one 1,300-line `server.ts`) | In VoiceGuard |
| --- | --- |
| Decoy Auntie prompt, `prompts/decoy.md`: a chatty 75-year-old Singaporean auntie who stalls scammers, never gives real data, and logs evidence types (claimed\_name, claimed\_agency, badge\_or\_case\_number, phone\_number, bank\_account, payment\_method, website\_or\_app, amount\_requested, threat) | **Copied as is** into `prompts/decoy.md`, now driven by a Qwen model. She also pushes the scammer to send links, so the Evidence Lab has something to open |
| Live call screener with a risk meter (Gemini Live) | Rebuilt: 5-second windows through Qwen, Nosana and Daytona |
| Police report draft (SPF format) | Rebuilt as the evidence pack, written by Qwen from the lab’s findings |
| Fact-check agent, 6 Singapore languages, simple mode | Out of scope today. Listed in the README roadmap |

No Gemini code or keys are imported. The judge should see a Qwen + Nosana + Daytona + Alook project.

## Sponsors: what, why, how

Each sponsor does a job that only it fits, so none looks bolted on. Daytona is the centre of the story, as the hack requires.

| Sponsor | What it does in VoiceGuard | Why this sponsor (the line for the judge) |
| --- | --- | --- |
| **Daytona** | 1) **Evidence Lab:** one sandbox per scam case. Headless Chromium opens every link the scammer pushes, takes a screenshot, records redirects and forms, hashes each artifact, then the sandbox is archived as a preserved forensic record. 2) **Deepfake Detector:** a Hugging Face wav2vec2 anti-spoof model runs in a warm sandbox. 3) **Scam-site simulator (demo only):** a second sandbox serves our labelled fake DBS page at a public preview URL, so the demo never touches real criminal sites. 4) Optional: hosts the dashboard on a preview URL | Scam links and APKs are hostile code. They must run somewhere isolated and disposable, never on Grandma’s phone or our server. A sandbox per case also gives a clean chain of custody |
| **Qwen Cloud** | `qwen3-asr-flash` transcribes each 5 s window. `qwen-plus` scores intent and writes the evidence report. `qwen-vl-max` reads the lab’s screenshot (“impersonates DBS, asks for OTP”). `qwen3-tts-flash` voices the scammer clip and Decoy Auntie | One provider covers speech, language, vision and voice. Qwen handles Singapore’s mix of English, Singlish and Chinese |
| **Nosana** | One GPU job on the **Ollama template** serving `qwen3:8b`. 1) **Screener:** a cheap first pass on every window of every call. 2) **Auntie’s brain:** her stalling dialogue runs here, with Qwen Cloud as backup | Screening 100% of calls and keeping scammers busy for many minutes must cost almost nothing. Open-weights Qwen on decentralised GPU does that, and the cloud only handles the hard cases |
| **Alook** | 1) **Build time:** a shared room where we two and our coding agent work together; the non-technical teammate can steer the agent from a phone. 2) **Product:** a family room where VoiceGuard’s alert lands and a **Guardian** agent answers “what happened to Ma’s call?” from the evidence pack | Alook is built for people and agents in one room, which is exactly what a family responding to a scam needs |

The design story in one sentence: **open-weights Qwen on Nosana screens every call cheaply, Qwen Cloud handles the hard thinking, Daytona safely detonates whatever the scammer sends, and Alook brings the family and agents together.**

## Architecture

One Node.js server orchestrates everything. The agents only produce signals and evidence; the fusion engine alone decides when to lock down.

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
  subgraph NOS["Nosana GPU: Ollama + qwen3:8b"]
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

Three phases on one timeline:

| Phase | Trigger | What runs | Output on screen |
| --- | --- | --- | --- |
| 1. Detect | Call starts | Per window: Qwen ASR, Qwen intent, Nosana screener. Once per call: Daytona deepfake check | Live transcript, four agent panels, rising risk meter |
| 2. Protect | Fusion says LOCKDOWN | App logic: hold the mock $8,000 PayNow transfer, alert family (Alook room or mock SMS) | Red CRITICAL overlay listing the actions taken |
| 3. Engage and collect | Right after LOCKDOWN | Decoy Auntie talks (Nosana brain, Qwen voice). Each link the scammer reveals goes to the Evidence Lab. Qwen VL reads the screenshot. Qwen writes the evidence pack | Auntie chat, evidence chips filling in, the fake-bank screenshot, a “Download evidence pack” button |

## Agents

There are nine agents. Each has one job and one file, and returns the same result envelope: `{ live, ms, data, note }`.

| # | Agent | Runs on | Input | Output | Fallback |
| --- | --- | --- | --- | --- | --- |
| 1 | Transcriber | Qwen `qwen3-asr-flash` | 5 s WAV window | Text | Scripted line for that window |
| 2 | Intent Analyst | Qwen `qwen-plus`, JSON mode | Running transcript | intent, urgency, coercion, financial\_request, impersonation (0 to 1), tactics\[\], reason, urls\[\] | Pre-computed scores |
| 3 | Screener | Nosana Ollama `qwen3:8b` via `/api/chat` | Latest window text | score 0 to 1, label scam / suspicious / normal | Pre-computed score |
| 4 | Deepfake Detector | Daytona warm sandbox, Python, `transformers`, `MelodyMachine/Deepfake-audio-detection-V2` | First 5 s of caller audio | synthetic 0 to 1 | Pre-computed 0.94 |
| 5 | Decoy Auntie | Brain: Nosana `qwen3:8b`, backup Qwen `qwen-plus`. Voice: Qwen TTS | Scammer’s last line + history, `prompts/decoy.md` | Her next line, spoken aloud | Scripted Auntie lines |
| 6 | Evidence Extractor | Qwen `qwen-plus`, JSON mode | Each scammer line | `[{type, value}]` using the decoy evidence types | Regex for URLs, phone numbers, bank accounts |
| 7 | Evidence Lab | Daytona sandbox per case + Qwen `qwen-vl-max` | Each new URL | Screenshot, final URL, redirects, page title, password / OTP fields, SHA-256 hashes, VL verdict | Pre-captured screenshot + rule verdict |
| 8 | Report Writer | Qwen `qwen-plus` | Transcript, scores, evidence, lab findings | Evidence pack (Markdown, SPF-report style) saved to `cases/<id>/` | Template filled from the evidence log |
| 9 | Guardian | A Claude Code agent connected to Alook, working in the repo’s `cases/` folder | Family questions in the Alook room | Plain answers and next steps (call the bank, report to police at 1800-255-0000) | Not needed in the demo path |

The scammer’s side of the conversation is scripted for the demo: four opening windows plus three follow-up lines that answer Auntie. Each line is pre-generated with Qwen TTS in the same synthetic voice.

## Evidence Lab: the Daytona case sandbox

The Evidence Lab is the hero of the demo. While Auntie keeps the scammer talking, a fresh sandbox safely opens whatever he sends and preserves it as evidence.

```mermaid
sequenceDiagram
  participant A as Decoy Auntie
  participant S as Scammer (scripted)
  participant C as Case manager
  participant L as Daytona Evidence Lab
  participant V as Qwen VL
  A->>S: "Aiyo, the link cannot open, send again slowly?"
  S->>A: "dbs-secure-sg.com/verify, key in the OTP"
  C->>L: create sandbox (snapshot voiceguard-lab, label case id)
  L->>L: Chromium opens URL, screenshot, log redirects and forms
  L->>L: SHA-256 of screenshot, HTML, HAR
  L-->>C: findings.json + screenshot.png
  C->>V: screenshot + findings
  V-->>C: "Impersonates DBS. Harvests login and OTP. Phishing, 0.97"
  C->>L: sandbox.archive() as preserved evidence
```

How it is built:

1. **Snapshot once at setup** (about 5 minutes, done by the coding agent before the demo): `Image.debianSlim('3.12').pipInstall(['playwright']).runCommands('playwright install --with-deps chromium')`, saved as snapshot `voiceguard-lab`. After that, each case sandbox starts in seconds.
2. **Per case:** `daytona.create({ snapshot: 'voiceguard-lab', labels: { case: id } })`, upload `sandbox/detonate.py`, run it with the URL, download `findings.json` and `screenshot.png`.
3. `detonate.py` opens the URL with a 15 s timeout and a mobile user agent. It records the redirect chain, final URL, title, inputs of type password and any OTP-like fields, external form actions and brand words (DBS, OCBC, UOB, POSB, Singpass). It saves the screenshot, HTML and SHA-256 of each file.
4. **After the verdict:** the sandbox is archived with `sandbox.archive()`, not deleted. The case ID, sandbox ID and file hashes go into the evidence pack as the chain of custody.

**Scam-site simulator (demo only).** The scammer’s domain, dbs-secure-sg.com, is fictional. A second sandbox, created with `public: true`, serves `demo/phish.html` (a fake bank login with an OTP box, plainly marked DEMO) via `python3 -m http.server`. `getPreviewLink(8000)` gives its URL. The scenario maps the spoken domain to that preview URL, and the UI labels it “simulated scam site”. This keeps the demo reproducible and never touches real criminal infrastructure.

**Deepfake Detector** uses the same pattern: a warm sandbox from snapshot `voiceguard-ml` (`pipInstall(['torch', 'transformers', 'numpy'])` with the model pre-downloaded). It receives the first 5 s WAV and prints `{ synthetic, label }`.

## Fusion rule and AAC safeguard

Intent decides whether to act. The synthetic voice and a phishing link only decide how hard to act, so a synthetic voice alone never triggers anything.

Inputs (0 to 1, the highest value seen so far in the call, so one calm sentence cannot cancel an earlier threat):

- **I** (intent) = 0.75 × Qwen intent + 0.25 × Nosana screener. If one is missing, use the other
- **S** (synthetic voice) = Deepfake Detector score
- **L** (link) = 1 if the Evidence Lab says phishing, 0.5 if suspicious, otherwise 0

| Order | Condition | Decision | Action |
| --- | --- | --- | --- |
| 1 | I ≥ 0.7 and (S ≥ 0.7 or L = 1) | LOCKDOWN | Hold transfer, CRITICAL overlay, alert family, Decoy Auntie takes over |
| 2 | I ≥ 0.6 | WARNING | Amber banner: “This caller is pressuring you for money. Hang up and call back on a number you trust.” |
| 3 | S ≥ 0.7 and I < 0.4 | SAFE, AAC safeguard | Log: “Synthetic voice but harmless intent. Could be an assistive speech device. No action.” |
| 4 | Otherwise | SAFE | Keep monitoring |

Risk meter (0 to 100) = 100 × max(I, 0.6 I + 0.25 S + 0.15 L). Each decision returns its reasons as sentences, so the event log explains itself.

Why the safeguard matters: anti-spoofing models flag text-to-speech voices, which is how AAC users (ALS, stroke, autism) speak. A guard that locks out on voice alone would cut them off. `fusion.test.ts` covers the demo case (LOCKDOWN), a real-voice scam (WARNING) and an AAC caller (SAFE).

## Repo layout and API contracts

The stack is Node 22 + TypeScript (run with `tsx`), Express, the `openai` SDK pointed at Qwen’s OpenAI-compatible URL, `@daytonaio/sdk` (the SDK, not Daytona MCP), and plain `fetch` to Nosana’s Ollama API. The dashboard is plain HTML, CSS and JS with no build step.

```text
voiceguard/
  ARCHITECTURE.md      this brief
  CLAUDE.md, AGENTS.md agent instructions
  README.md            written for the AI judge
  .env.example         blank keys
  prompts/decoy.md     copied from scam-shield
  src/server.ts        Express routes
  src/config.ts        keys, withFallback(), AgentResult
  src/fusion.ts        + fusion.test.ts
  src/scenario.ts      the one demo script + fallback values
  src/case.ts          case manager, evidence log, cases/<id>/
  src/agents/qwen.ts   transcribe, intent, extract, vision, report, tts
  src/agents/nosana.ts screener, auntie brain
  src/agents/daytona.ts lab, deepfake, scam-site simulator
  sandbox/detonate.py  runs inside the Evidence Lab
  sandbox/deepfake.py  runs inside the ML sandbox
  scripts/setup.ts     builds snapshots, warms sandboxes, generates voices
  demo/phish.html      fake bank page, marked DEMO
  audio/               generated clips
  cases/               evidence packs (Guardian reads these)
  public/              index.html, app.js, style.css
```

Result envelope for every agent: `type AgentResult<T> = { live: boolean; ms: number; data: T; note?: string }`. The note says why it fell back.

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /api/status` | none | `{ qwen, nosana, daytona, alook }`, each `live`, `fallback` or `warming` |
| `POST /api/settings` | `{ QWEN_API_KEY?, NOSANA_URL?, DAYTONA_API_KEY? }` | Same as status. Kept in memory only |
| `POST /api/call/start` | none | `{ caseId, windows: n, audioUrl }`, and the deepfake check starts |
| `POST /api/call/window` | `{ caseId, index }` | `{ asr, intent, screener }` as AgentResults, plus `fusion: { decision, risk, aac, reasons[] }` |
| `GET /api/call/deepfake?caseId` | none | `AgentResult<{ synthetic, label, model }>` |
| `POST /api/protect` | `{ caseId }` | `{ transferHeld: { amount, ref }, familyAlert: { channel: 'alook' or 'mock', message } }` |
| `POST /api/auntie/turn` | `{ caseId, turn }` | `{ scammerLine, scammerAudio, auntie: AgentResult<{ text, audioUrl }>, evidence: [{ type, value }] }` |
| `POST /api/lab/detonate` | `{ caseId, url }` | `AgentResult<{ sandboxId, finalUrl, redirects[], title, hasPassword, hasOtp, brands[], screenshotUrl, sha256: {}, verdict, confidence, reason }>` |
| `POST /api/case/report` | `{ caseId }` | `AgentResult<{ markdown, downloadUrl }>` |

The browser drives the timeline: it plays each window’s audio, calls `/api/call/window` every 5 s, and polls deepfake once. On LOCKDOWN it calls protect, then loops `auntie/turn` three times, calls detonate for each new URL, and finally calls report.

## Fallbacks: the demo never breaks

Every external call goes through one `withFallback(live, fallback, timeoutMs)` helper. A missing key or a timeout returns the pre-computed answer, and the panel says so honestly.

| Service | Timeout | Fallback | Risk today |
| --- | --- | --- | --- |
| Qwen ASR | 15 s | Scripted text per window | Low once the voucher is active |
| Qwen intent, extractor, report | 15 s | Pre-computed scores, regex evidence, report template | Low |
| Qwen VL | 20 s | Pre-written verdict for the demo page | Low |
| Qwen TTS | at setup only | Clips are generated once and committed to `audio/`. If generation fails, the browser’s built-in speech reads the lines | Low |
| Nosana screener and Auntie brain | 8 s | Pre-computed score; Auntie falls back to Qwen Cloud, then to scripted lines | Medium: the job must be running |
| Daytona Deepfake Detector | 60 s | Pre-computed 0.94 | Medium: the model is large, so warm it at setup |
| Daytona Evidence Lab | 45 s | Pre-captured screenshot and findings, committed to `demo/` | Medium: needs the snapshot built at setup |
| Alook family alert | 5 s | Mock SMS card in the UI | High: depends on whether Alook can receive posts (open question) |

- Each panel shows a green **LIVE** or grey **FALLBACK** badge plus latency in ms. Hovering shows the reason, for example “no key” or “timeout after 8000 ms”.
- The header shows all four sponsors’ status, with a **Warm up** button that pre-creates the sandboxes 2 minutes before the demo.
- Run `npm run setup` once keys are in. It builds both snapshots, generates voices and saves fallback screenshots, so even fallback mode shows real captured output.

## The demo

One call, “Cloned grandson”, in 3 minutes. One person speaks and the other clicks.

| Time | On screen | Presenter says |
| --- | --- | --- |
| 0:00 | Dashboard idle, all four sponsor badges green | “Scammers now clone a grandchild’s voice. Ah Ma can’t tell. VoiceGuard can.” |
| 0:15 | Click **Incoming call**. The synthetic voice plays; the transcript streams | “Every 5 seconds, four agents on three sponsors analyse the call.” |
| 0:20 to 0:45 | Panels fill: Qwen intent climbs to 0.9 (“fake emergency, secrecy demand”), Nosana screener says scam, Daytona deepfake says synthetic 0.94 | “Qwen reads what he says. Nosana double-checks. Daytona tests whether the voice is real.” |
| 0:45 | Red **CRITICAL**: $8,000 transfer held, family alerted in Alook | “Lockdown. The money stays, the family knows.” |
| 1:00 to 1:50 | Auntie talks in her own voice and stalls. The scammer gives the link, a bank account and a phone number. Evidence chips appear | “Now we fight back. Decoy Auntie keeps him busy and gets him to reveal everything.” |
| 1:50 to 2:20 | Evidence Lab card: sandbox ID, then the fake DBS page screenshot appears with the Qwen VL verdict “Phishing, harvests OTP” | “Every link he sends opens in a throwaway Daytona sandbox, never on her phone.” |
| 2:20 to 2:45 | Click **Evidence pack**: report with transcript, evidence, screenshot and SHA-256 hashes. Flash the Alook room where the Guardian answers the family | “A police-ready case file in under 3 minutes. And if Ah Ma uses a speech device, we never lock her out.” |
| 2:45 | Architecture slide (the mermaid diagram) | “Daytona, Qwen, Nosana, Alook. Thank you.” |

Script (generated with Qwen TTS, male voice for the scammer, warm older female voice for Auntie):

1. Scammer, window 1: “Ah Ma, it’s me, Wei Jie. Can you hear me? I’m in big trouble, please don’t panic.”
2. Window 2: “I got into a car accident and the police are holding me. The other driver wants eight thousand dollars now.”
3. Window 3: “Please don’t tell Mummy, she will scold me. You must transfer the money today, very urgent.”
4. Window 4: “Go to dbs-secure-sg dot com slash verify and key in the OTP the bank sends you.”
5. After Auntie’s first stall: “Ah Ma, quickly, have you opened the link? dbs-secure-sg.com slash verify.”
6. After her second: “Never mind the spectacles! Transfer to account 123-456789-0, name Tan Logistics.”
7. After her third: “My lawyer Mr Lim will call you from 9123 4567. Do it now or I go to jail.”

Dashboard layout, one screen, dark and minimal:

```text
+------------------------------------------------------------------+
| VoiceGuard   Qwen LIVE | Nosana LIVE | Daytona LIVE | Alook LIVE  |
+------------------------------------------------------------------+
| [Incoming call: "Wei Jie"  > ]   Transcript ...................   |
+---------------+---------------+---------------+------------------+
| Intent        | Screener      | Deepfake      | Risk  [#####-] 91 |
| Qwen 820 ms   | Nosana 310 ms | Daytona 6.1 s | LOCKDOWN          |
| intent 0.92   | scam 0.88     | synthetic 0.94|                   |
+---------------+---------------+---------------+------------------+
| Decoy Auntie chat           | Evidence Lab                        |
| A: Wait ah, spectacles...   | sandbox sb-3f2  [screenshot]        |
| S: account 123-456789-0     | Phishing 0.97: harvests OTP         |
| Evidence: [link] [acct] [ph]| [Download evidence pack]            |
+------------------------------------------------------------------+
```

## Alook: build time and product

[Alook](https://github.com/alookai/alook) puts people and local coding agents in the same rooms. Agents keep running on our own laptop, and we talk to them from desktop or phone. We use it twice.

**Setup (ab’s laptop, about 10 minutes):**

1. Sign up at alook.ai, choose Studio, apply ALOOKHACK26.
2. Install Node.js 22.12 or newer and Claude Code. Run `npx @alook/app onboard`, which connects the machine and detects Claude Code. The local console is at `http://localhost:15210`.
3. Create a server **VoiceGuard HQ** and invite the teammate. Channels: `#build`, `#status`, `#family`.
4. Create two agents on the laptop:
   - `@builder`: Claude Code with its working folder set to a clone of `uva-1009/voiceguard`. It reads `CLAUDE.md`, then this brief.
   - `@guardian`: Claude Code with its working folder set to `voiceguard/cases/`. Its `cases/CLAUDE.md` says: “You are Guardian, a calm family helper. Answer questions about scam cases using only the files here. Suggest next steps: call the bank’s hotline, report at police.gov.sg or call 1800-255-0000.”

**1. Build time, in `#build`.** Either of us types plain asks: “pull the latest and start the app”, “the Nosana URL is ready”, “make the risk meter bigger”. `@builder` runs them on the laptop and replies. This is how two non-technical people steer a coding agent, including from a phone. The cloud Claude in this project writes most of the code and pushes to GitHub; `@builder` pulls, runs and fixes locally.

**2. Product, in `#family`.** After the lockdown, the family room shows the alert and the teammate, playing the daughter, asks “@guardian what happened to Ma’s call?”. Guardian reads `cases/<id>/report.md` and answers with the summary, the evidence and the next steps. If Alook has a simple way to post messages from code, VoiceGuard posts the alert into `#family` automatically; otherwise the app shows a mock SMS and the teammate asks Guardian by hand.

For the README: one screenshot of `#build` and one of `#family`, captioned “humans and agents in one room, at build time and in the product”.

## Team plan

The cloud Claude in this project writes all the code and pushes it to GitHub. ab hosts the laptop and holds the keys. The teammate owns Nosana and the pitch.

| Role | Person | Owns |
| --- | --- | --- |
| Builder | Cloud Claude (this project), helped by `@builder` in Alook | All code, `npm run setup`, README, pushes to `main` |
| Host and keys | ab | Daytona and Qwen keys, the laptop running Alook and the app, clicking through the demo |
| Ops and pitch | Teammate | Nosana GPU job, playing the daughter in `#family`, presenting, making the repo public, submitting |

**ab, step by step:**

1. **Daytona:** claim the code with your Luma email, redeem at daytona.io, then app.daytona.io, Keys, Create key. Save it in a private note.
2. **Qwen Cloud:** confirm the voucher arrived (Home, View free quota). Buy the Essential Token Plan. Create an API key. Note the API base URL the console shows (not the key) and post it in `#status`.
3. **Laptop:** install Node.js 22 LTS from nodejs.org and Claude Code, and sign in.
4. **Alook:** do the setup in the Alook section: server, channels, `@builder` and `@guardian`.
5. **Run the app:** in `#build`, ask `@builder`: “Clone uva-1009/voiceguard, install, and create .env from .env.example.” Open `.env` in Notepad yourself and paste the keys. Then ask: “Run npm run setup, then npm start.” Open `http://localhost:3000`.
6. **Check:** all four badges show LIVE. Post anything red in this project thread.

**Teammate, step by step:**

1. **Nosana:** claim the code with your Luma email and redeem at deploy.nosana.com. Open Templates, choose **Ollama**, set the model to `qwen3:8b`, pick any available GPU, and Deploy.
2. When the job shows Running, open its service URL in a browser. It should say “Ollama is running”. Post the URL in `#status` (it is not a secret, but keep it off public pages).
3. **Alook:** accept ab’s invite to VoiceGuard HQ.
4. **Pitch:** learn the presenter lines in the demo table. Make one slide with the architecture diagram.
5. **At 4:20 PM:** make `uva-1009/voiceguard` public, then submit the project on the event form with the repo link.

| Time (SGT) | Cloud Claude | ab | Teammate |
| --- | --- | --- | --- |
| 3:30 to 3:50 | Core server, agents with fallbacks, fusion + tests, dashboard | Daytona and Qwen keys, Node, Claude Code, Alook | Nosana job, join Alook |
| 3:50 to 4:05 | Evidence Lab, Auntie loop, report, setup script; push | `@builder` pulls and runs setup | Test the Nosana URL, write pitch lines |
| 4:05 to 4:20 | README with diagram and screenshots; fix whatever is red | Run the demo twice, report issues | Rehearse twice with ab |
| 4:20 to 4:30 | Freeze | Final run | Make repo public, submit |

## Rules for coding agents

1. **Read this brief first.** It wins over anything else in the repo.
2. **Stack is fixed:** Node 22 + TypeScript with `tsx`, Express, the `openai` SDK for Qwen, `@daytonaio/sdk` (never Daytona MCP at runtime), `fetch` for Nosana, and a no-build HTML dashboard.
3. **Never break the demo.** Every external call uses `withFallback` and returns the `AgentResult` envelope. A missing key means fallback, never a crash or a blank panel.
4. **Secrets:** keys only in `.env` (git-ignored) or the Settings panel. Never log, commit or echo them. `.env.example` has blanks.
5. **Config, not code, for anything uncertain:** Qwen base URL and model names, Nosana URL and model, and snapshot names all live in `.env` with sensible defaults.
6. **One file per agent**, short functions, a comment at the top of each file saying which sponsor it uses and why. The judge reads code.
7. **Commit small and often** with clear messages, and push to `main` before 4:20 PM.
8. **README is a deliverable:** one-line pitch, problem, the mermaid diagram, the sponsor table, the fusion rule, 3-command setup, the demo script, live versus fallback, Alook screenshots, roadmap.
9. **Test the fusion rule** in `fusion.test.ts`: lockdown, warning and the AAC case.
10. **Safety:** Auntie never gives real personal data and never confirms a transfer. The scam-site page says DEMO in large text. The lab only opens URLs that come from the scenario or the simulator.

Cut list. If behind schedule, cut from the top and never cut the last line:

1. Alook automatic posting (the teammate asks Guardian by hand instead)
2. Daytona hosting of the dashboard
3. Live deepfake model (keep its fallback score)
4. Live Auntie voice via TTS (use browser speech)
5. Live Evidence Lab screenshot (show the pre-captured one, still labelled)
6. **Never cut:** the one demo path, the fallbacks, the LIVE/FALLBACK badges and the README

## Open questions

- [ ] Which API base URL does the Qwen Cloud console show? The default is `https://dashscope-intl.aliyuncs.com/compatible-mode/v1`. Post the URL, never the key.
- [ ] Does ab’s laptop have Claude Code installed and signed in? If not, the app can be hosted on a Daytona preview URL instead, and Alook is used from the browser only.
- [ ] Can Alook receive a message from code (webhook or API)? This decides automatic posting to `#family`.
- [ ] Does the Nosana Ollama template list `qwen3:8b`? If not, use the largest Qwen model it offers and set `NOSANA_MODEL` to match.
- [ ] Is there an event submission form, and does it need a video? If it does, record the demo on the laptop at 4:15 PM.
