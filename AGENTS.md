# `ch-mutterschaft-eo` — Project Instructions

- **Scope**: Switzerland 2025–2026 Federal Maternity (`Mutterschaftsentschädigung`, MSE) & Other-Parent / Paternity (`Entschädigung des andern Elternteils`, EAE) EO Calculator (`calculator-kit v1.1.0`, M05, bilingual `de-CH` primary + `en` secondary).
- **Truth-First Constitution**: Before changing any statutory rate, threshold, or formula, read [LAW-SPEC.md](docs/LAW-SPEC.md), [HANDOFF.md](docs/HANDOFF.md), and [KNOWLEDGE.md](docs/KNOWLEDGE.md). Never derive Oracles from code output.
- **Single Source of Truth**: `tools/calculator-kit/descriptor.json` == `calc-descriptor.js` ← delegated by `calc.js` ← consumed by `app.js`.
- **Privacy & Storage**: Strict `privacy.storage: "optIn"` (0 `localStorage` writes before explicit opt-in, including language switching), generation-fenced `OPTIN_GEN_KEY`, rollback on `QuotaExceededError`, never delete `.state.v2.lock`.
