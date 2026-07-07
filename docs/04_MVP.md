# 04 MVP

Timeline: 3 months
Team: 1 developer
Platform: desktop Web first
Implementation direction: desktop Web first, Expo iOS after the web loop is proven

## 1. MVP Definition

The MVP is not the full English Bootcamp product.

The MVP is one complete daily training loop:

```text
Dashboard
-> Daily plan
-> Listening task
-> Speaking task
-> Phrase save
-> Weakness update
-> Progress visible
```

## 2. Must Have

1. Dashboard
2. Daily training plan
3. AI-generated listening task
4. Audio playback
5. Voice input
6. Speech-to-text
7. AI scoring
8. Phrase Brain
9. Weakness Engine v1
10. Progress trend

## 3. Must Not Have

- community
- leaderboard
- full Expo client before the web loop works
- full course library
- video lessons
- teacher marketplace
- team accounts
- offline AI
- complex memory algorithm
- advanced pronunciation heatmap
- browser extension
- App Store subscription in first internal build

## 4. MVP User Story

As a 37-year-old Chinese adult learner, I open English Bootcamp after work.

I see today's 25-minute plan.

I listen to a realistic English conversation without subtitles.

I describe what I understood.

The AI tells me which chunks I missed and why.

Then I answer a realistic speaking question.

The AI scores my fluency and gives me a more natural answer.

The app saves my weak phrases and uses them in tomorrow's training.

## 5. MVP Screens

Build only these:

1. Today Dashboard
2. Listening Lab
3. Speaking Trainer
4. Phrase Brain
5. Weaknesses
6. Session Result

Settings can be minimal:

- microphone permission
- daily minutes
- speech provider choice if needed

## 6. MVP Development Phases

## Phase 0: Product Validation

Time: 1-2 weeks

Goal:

- prove the loop manually

Build:

- rough local prototype
- AI prompt tests
- audio record/playback test
- simple persistence

Exit criteria:

- 5-10 real sessions completed
- AI feedback is specific
- at least 30 phrases saved

## Phase 1: App Foundation

Time: 2 weeks

Goal:

- web app shell and Cloudflare-backed data

Build:

- Vite React web shell
- Dashboard skeleton
- Cloudflare Worker API skeleton
- D1 schema and migrations
- shared API contracts
- TrainingSession model

Exit criteria:

- app launches
- sessions persist
- dashboard reads real data

## Phase 2: Listening Lab

Time: 2 weeks

Goal:

- first complete training mode

Build:

- script generation
- Xiaomi MiMo TTS playback through Cloudflare
- optional R2 audio cache
- recall input
- AI diagnosis
- ListeningFailure save
- phrase extraction

Exit criteria:

- 10 listening sessions completed
- saved failures affect future plan

## Phase 3: Speaking Trainer

Time: 2 weeks

Goal:

- voice answer and scoring

Build:

- recorder
- STT
- response latency
- AI scoring
- SpeakingRecord save
- improved answer

Exit criteria:

- 10 speaking sessions completed
- scores are stable enough to guide training

## Phase 4: Phrase Brain and Weakness Engine

Time: 2 weeks

Goal:

- make the product adaptive

Build:

- phrase list/detail
- review scheduling
- weakness aggregation
- top weakness display
- planner integration

Exit criteria:

- due phrases reappear
- top weaknesses update from real failures

## Phase 5: Polish and Trial

Time: 2 weeks

Goal:

- make it usable daily

Build:

- loading states
- failure states
- result page polish
- 7-day progress trend
- prompt tuning
- Expo readiness check for shared contracts

Exit criteria:

- one full week of daily use
- no data loss
- recoverable AI/network failures

## 7. MVP Acceptance Criteria

MVP is done when:

- user can start today's plan from Dashboard
- listening task generates, plays, diagnoses, and saves results
- speaking task records, transcribes, scores, and saves results
- phrase library grows from real sessions
- weakness list changes from real failures
- next plan uses saved phrase/weakness data
- progress trend reflects real usage
- app restarts without losing data

## 8. Main Risks

| Risk | Mitigation |
| --- | --- |
| AI feedback too generic | enforce structured output and examples |
| generated English too textbook-like | Native Speaker Agent prompt and sample checks |
| TTS provider latency or quota changes | keep provider interface and system TTS fallback |
| STT inaccurate | keep Whisper fallback |
| user feels no progress | dashboard shows latency, active phrases, and scores |
| scope grows | keep only daily training loop |

## 9. First Build Cut

The first internal build should contain:

- Dashboard
- one Listening task
- one Speaking task
- phrase save
- weakness save
- local progress
- Cloudflare D1 persistence

Skipped:

- Shadowing Studio in the first build
- Expo screens until the web loop works
- subscriptions
- onboarding
- advanced reports

Add them only after the daily loop is working.
