# 03 Technical Design

Product: English Bootcamp
Platform: desktop Web first, Expo iOS later
Client: Vite React web first; Expo consumes the same API later
Storage: Cloudflare D1 for structured data; Cloudflare R2 for audio
AI: LLM API through thin gateway

## 1. Technical Goal

Build the smallest architecture that supports this loop:

```text
daily plan
-> AI task
-> audio interaction
-> AI scoring
-> saved phrase/weakness
-> next daily plan
```

## 2. App Modules

```text
EnglishBootcampApp
├── apps/web
│   ├── Dashboard
│   ├── ListeningLab
│   ├── SpeakingTrainer
│   ├── PhraseBrain
│   ├── Weaknesses
│   └── Progress
├── apps/mobile
│   └── Expo app after web loop is proven
├── packages/contracts
├── packages/agents
└── workers/api
```

## 3. Client Technology

Use:

- Vite React for desktop web
- Expo for iOS after the web loop is stable
- TypeScript
- shared validation schemas
- browser audio recording for web
- native Expo audio recording later

Avoid for MVP:

- SwiftUI/macOS-native app
- heavy state framework
- custom audio engine
- new dependency for simple UI controls
- simultaneous full Web and Expo UI implementation

## 4. Service Layer

## 4.1 TrainingPlanner

Responsibility:

- generate today's task list from local state

Inputs:

- recent sessions
- due phrases
- active weaknesses
- daily target minutes

Output:

- ordered training tasks

MVP:

- rule-based planner
- LLM only writes content and coaching text

## 4.2 AgentClient

Responsibility:

- call AI Gateway
- validate structured responses
- retry recoverable failures
- return typed results

Agent calls:

- generate daily plan copy
- generate listening script
- diagnose listening recall
- generate speaking prompt
- score speaking answer
- explain phrase

## 4.3 AudioRecorder

Responsibility:

- microphone permission
- recording lifecycle
- audio file path
- response latency measurement

## 4.4 SpeechRecognizer

MVP option:

- Whisper-compatible cloud STT through the Cloudflare adapter

Fallback:

- a second Whisper-compatible provider if accuracy, latency, or cost becomes a blocker

## 4.5 TextToSpeechPlayer

MVP primary:

- Xiaomi MiMo-V2.5-TTS through Cloudflare Workers

Fallback:

- browser/system TTS for local development or degraded mode

Why:

- English Bootcamp needs natural voice, controllable style, and repeatable audio drills.
- TTS keys must stay server-side.
- Generated audio can be cached in R2 by script hash, voice, speed, and style.

Provider contract:

- input: text, voice, speed, style, format
- output: playable audio URL or streamed audio
- storage: optional R2 object key

Later:

- add provider comparison only when Xiaomi voice quality, latency, price, or availability becomes a blocker

## 4.6 WeaknessEngine

Responsibility:

- classify failures
- aggregate severity
- select top weaknesses
- schedule next training

MVP:

- weighted counts by category and recency

## 5. Backend

Use a Cloudflare-first backend:

- Cloudflare Workers
- Cloudflare D1
- Cloudflare R2

Responsibilities:

- hide API keys
- proxy LLM/STT requests
- rate limit
- validate request shape
- redact logs
- return structured JSON
- store structured training data in D1
- store audio and generated speech in R2

Do not use Supabase for MVP.

## 5.1 Auth For MVP

Start with the smallest auth surface that protects user data:

- internal/dev build: single-user access code or signed session token
- public beta: email magic link or Apple sign-in
- every D1 row must include `userId`

Do not build roles, teams, organizations, or social identity in MVP.

## 6. Data Flow

## 6.1 Listening Flow

```text
Dashboard
-> TrainingPlanner selects Listening task
-> AgentClient requests listening script
-> Cloudflare Worker requests Xiaomi TTS
-> R2 caches generated audio
-> client plays audio
-> user submits recall
-> AgentClient requests diagnosis
-> Repository saves ListeningFailure
-> Repository upserts PhraseMemory
-> WeaknessEngine updates WeaknessProfile
```

## 6.2 Speaking Flow

```text
Dashboard
-> TrainingPlanner selects Speaking task
-> AgentClient requests speaking prompt
-> AudioRecorder records answer
-> SpeechRecognizer transcribes
-> AgentClient requests scoring
-> Repository saves SpeakingRecord
-> Repository upserts PhraseMemory
-> WeaknessEngine updates WeaknessProfile
```

## 7. Database Tables

Core tables:

- User
- TrainingSession
- PhraseMemory
- ListeningFailure
- SpeakingRecord
- WeaknessProfile
- Progress

Audio files and generated TTS output live in R2, not D1.

## 7.1 User

| Field | Type |
| --- | --- |
| id | UUID |
| nativeLanguage | TEXT |
| targetAccent | TEXT |
| currentLevel | TEXT |
| dailyMinutes | INTEGER |
| startDate | DATETIME |
| createdAt | DATETIME |

## 7.2 TrainingSession

| Field | Type |
| --- | --- |
| id | UUID |
| userId | UUID |
| type | TEXT |
| title | TEXT |
| targetWeaknessIds | JSON |
| targetPhraseIds | JSON |
| durationSeconds | INTEGER |
| score | REAL |
| completedAt | DATETIME NULL |
| createdAt | DATETIME |

## 7.3 PhraseMemory

| Field | Type |
| --- | --- |
| id | UUID |
| userId | UUID |
| phrase | TEXT |
| meaning | TEXT |
| example | TEXT |
| source | TEXT |
| recognitionLevel | INTEGER |
| hearingLevel | INTEGER |
| usageLevel | INTEGER |
| status | TEXT |
| failCount | INTEGER |
| successCount | INTEGER |
| nextReviewAt | DATETIME |
| updatedAt | DATETIME |

## 7.4 ListeningFailure

| Field | Type |
| --- | --- |
| id | UUID |
| userId | UUID |
| sessionId | UUID |
| phraseId | UUID NULL |
| transcript | TEXT |
| userRecall | TEXT |
| failureType | TEXT |
| explanation | TEXT |
| severity | INTEGER |
| audioStartMs | INTEGER NULL |
| audioEndMs | INTEGER NULL |
| createdAt | DATETIME |

## 7.5 SpeakingRecord

| Field | Type |
| --- | --- |
| id | UUID |
| userId | UUID |
| sessionId | UUID |
| prompt | TEXT |
| transcript | TEXT |
| audioPath | TEXT NULL |
| fluencyScore | INTEGER |
| pronunciationScore | INTEGER |
| naturalnessScore | INTEGER |
| grammarScore | INTEGER |
| responseLatencyMs | INTEGER |
| improvedAnswer | TEXT |
| createdAt | DATETIME |

## 7.6 WeaknessProfile

| Field | Type |
| --- | --- |
| id | UUID |
| userId | UUID |
| category | TEXT |
| type | TEXT |
| label | TEXT |
| evidenceCount | INTEGER |
| severity | INTEGER |
| lastSeenAt | DATETIME |
| nextTrainingAt | DATETIME |
| status | TEXT |

## 7.7 Progress

| Field | Type |
| --- | --- |
| id | UUID |
| userId | UUID |
| date | DATE |
| trainingMinutes | INTEGER |
| listeningScore | INTEGER |
| speakingScore | INTEGER |
| activePhrases | INTEGER |
| weakPhrases | INTEGER |
| averageLatencyMs | INTEGER |
| streakDay | INTEGER |

## 8. AI Agent Contracts

## 8.1 Coach Agent

Purpose:

- daily plan

Output must include:

- tasks
- duration
- target weakness
- target phrases
- difficulty

## 8.2 Native Speaker Agent

Purpose:

- realistic listening and speaking material

Output must include:

- scenario
- script
- target chunks
- follow-up questions

## 8.3 Examiner Agent

Purpose:

- scoring

Output must include:

- fluency
- pronunciation
- naturalness
- grammar
- response latency assessment
- improved answer
- weakness updates

## 8.4 Linguist Agent

Purpose:

- explain why the user missed a phrase or sentence

Output must include:

- issue type
- short explanation
- examples
- next drill suggestion

## 9. Verification

Minimum checks:

- create and complete a listening session
- create and complete a speaking session
- persist records
- restart app and reload dashboard
- generate next plan from saved weaknesses
- validate AI JSON before writing to database

Non-trivial logic gets one small runnable check:

- phrase review scheduling
- weakness aggregation
- AI response parsing

## 10. Privacy and Security

Rules:

- no API keys in app bundle
- AI calls through gateway
- no public profile
- D1-backed training history for authenticated users
- redact server logs
- make cloud STT explicit if enabled
