# VoiceGuard

Real-time AI voice-fraud defense for elderly Singaporeans, built at the Daytona HackSprint Singapore (19 Dec 2026).

Four agents listen to a call in 5-second windows: Qwen Cloud reads what the caller says, Nosana gives a fast second opinion, a deepfake model in a Daytona sandbox checks whether the voice is synthetic, and any scam link is opened safely in a throwaway Daytona sandbox. On high risk, the transfer is held, family is alerted, and the Decoy Auntie keeps the scammer talking while evidence is collected. An accessibility safeguard means a synthetic but harmless voice (an AAC user) is never locked out.

Full design: [ARCHITECTURE.md](ARCHITECTURE.md). Build in progress.
