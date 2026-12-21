# Govt Scheme Navigator: documentation index

> **Read this first.** What exists today: [../DATA_PIPELINE.md](../DATA_PIPELINE.md) (real data flow), [../ELIGIBILITY_PARSING.md](../ELIGIBILITY_PARSING.md)
> (how eligibility is derived), [../DATA_VERIFICATION.md](../DATA_VERIFICATION.md), [../HISTORY.md](../HISTORY.md) (what the fake catalog was and how it was removed).
> The documents in this folder are **design documents**: they describe intended features, several of which are not built. Status is listed
> per document below. Documents about the old fake ingestion pipeline were moved to [../history/](../history/) with a banner.

## Status of the design documents

| Document | Status |
|---|---|
| Govt Scheme Navigator System Architecture | Vision and roadmap. The live system is Next.js route handlers on Vercel + Neon Postgres, not the Python stack described. |
| Household Welfare Graph and Family Eligibility Engine | Design. Single-citizen eligibility is built (`web/src/lib/eligibility-engine.ts`); the household graph is not. |
| Document Vault and Scheme Readiness Meter | Partly built (vault upload to Cloudinary, readiness API). The official source publishes no required-document lists, so scheme readiness cannot be computed from real data yet. |
| In-Memory Bitmask Rule Engine Architecture | Design only; the live engine evaluates rules per request. |
| Two-Stage Query Rewriter and Multi-Engine Router | Design only; the advisor uses tool calls (`web/src/lib/chat-tools.ts`). |
| Multimodal Vision OCR and Citizen Fact Provenance | Design; partly prototyped. |
| Voice-First Indic Kiosk Gateway Architecture, Gemini Live Voice Kiosk Gateway ... | Design only. |
| GovShemex Flutter Client State Architecture ... | Obsolete: the Flutter app was removed; the client is the Expo app in `mobile/` and the Next.js web app. |
| Indian Administrative Hierarchy and Fiscal Revenue Architecture | Background reference, not about this codebase. |
| Ingestion / crawler / harvester / domain-model documents | **Moved to [../history/](../history/)**: they describe code that no longer exists. |

Wiki-style `[[links]]` inside the design documents to the moved documents now resolve to `docs/history/`.
