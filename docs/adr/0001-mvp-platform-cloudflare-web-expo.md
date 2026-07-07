# ADR 0001: Web-First, Expo-Ready, Cloudflare-First MVP

Date: 2026-07-07

## Status

Accepted

## Context

The initial product documents described a macOS-native SwiftUI app with local SQLite. The product direction has changed to a hybrid implementation:

- desktop experience through Web
- iOS experience through Expo
- backend through Cloudflare
- Xiaomi MiMo for TTS

For a one-developer MVP, building two full clients at once would slow the daily training loop.

## Decision

Build the MVP as:

- Vite React web app first for the computer/desktop experience
- Expo iOS app after the web training loop is proven
- Cloudflare Workers as the API and AI gateway
- Cloudflare D1 as the canonical structured data store
- Cloudflare R2 for audio files and generated audio cache
- Xiaomi MiMo-V2.5-TTS behind a provider adapter
- Whisper-compatible STT behind a provider adapter

Shared code should be limited to:

- API contracts
- validation schemas
- domain types
- AI prompts
- provider adapters where practical

Do not share UI between Web and Expo unless it stays simpler than duplicated native UI.

## Consequences

- The MVP is no longer local-first.
- Auth/session design is required before user data reaches D1.
- Audio files must not be stored in D1.
- The first implementation issues should build the web training loop before Expo screens.
- Expo must consume the same API contracts, not a separate backend.
