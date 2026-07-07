# English Bootcamp Context

## Product

English Bootcamp is an AI private English training system for a 37-year-old Chinese adult learner who wants a 90-day breakthrough in real listening and speaking.

The product is not a course catalog, grammar app, vocabulary app, or video lesson app.

## Core Loop

```text
today's plan -> listening/speaking task -> voice interaction -> AI feedback -> phrase/weakness saved -> next plan adapts
```

Every MVP feature should support this loop.

## User

The first user:

- is a Chinese adult
- reads English better than they hear it
- watches English videos but misses real speech
- can do simple daily communication
- needs faster listening comprehension and speaking response
- values practical fluency over perfect grammar

## Domain Terms

### Training Plan

The daily set of tasks generated from recent progress, due phrases, and active weaknesses.

### Listening Lab

A training mode where the user hears realistic English without subtitles, recalls meaning, receives diagnosis, and saves missed chunks.

### Speaking Trainer

A training mode where the user answers realistic prompts by voice and receives fluency, pronunciation, naturalness, grammar, and latency feedback.

### Phrase

A reusable spoken chunk, not a single vocabulary word.

Examples:

- `figure out`
- `what are you up to`
- `I was wondering if...`

### Phrase Brain

The user's personal phrase memory, tracking whether each phrase can be recognized, heard, and actively used.

### Weakness

A repeated listening, speaking, or phrase activation problem backed by evidence from sessions.

### Weakness Engine

The system that aggregates failures and selects what tomorrow's training should target.

## Architecture Terms

### Web First

The desktop/computer experience is implemented first as a Vite React web app.

### Expo Ready

The iOS app is planned for Expo, but Expo screens should wait until the web training loop works.

### Cloudflare First

Workers, D1, and R2 are the default backend stack for MVP.

### Speech Provider

A replaceable backend adapter for TTS or STT. The client should not call provider APIs directly.
