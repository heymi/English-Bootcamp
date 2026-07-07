# English Bootcamp Agent Guide

## Product Direction

English Bootcamp is an AI English training system for a 37-year-old Chinese adult who wants a 90-day breakthrough in real listening and speaking.

Keep every implementation decision tied to the daily adaptive training loop:

```text
today's plan -> listening/speaking task -> voice interaction -> AI feedback -> phrase/weakness saved -> next plan adapts
```

## Current Architecture Direction

- Desktop: Vite React web app first.
- iOS: Expo app after the web training loop is proven.
- Backend: Cloudflare Workers.
- Database: Cloudflare D1 for structured training data.
- Audio storage: Cloudflare R2.
- TTS: Xiaomi MiMo-V2.5-TTS behind a Cloudflare Worker adapter.
- STT: Whisper-compatible provider behind an adapter; keep fallback support.

Do not reintroduce SwiftUI/macOS-native implementation unless the product direction changes explicitly.

## Scope Discipline

- Build the smallest daily training loop first.
- Do not add community, leaderboard, course catalog, subscriptions, or advanced pronunciation heatmaps in MVP.
- Do not scaffold both Web and Expo UI at the same time unless an issue explicitly asks for it.
- Prefer shared types, schemas, prompts, and API contracts over shared UI.

## Agent skills

### Issue tracker

Issues and PRDs are tracked in GitHub Issues. External PRs are not a triage surface. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default mattpocock/skills triage vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

This is a single-context repo. See `docs/agents/domain.md`.
