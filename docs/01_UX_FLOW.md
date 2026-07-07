# 01 UX Flow

Product: English Bootcamp
User: 37-year-old Chinese adult learner
Goal: 90-day breakthrough in real English listening and speaking

## 1. Core UX Principle

The user should not browse courses.

The user should open the app, see today's training, start, speak, listen, get feedback, and leave with a clearer weakness model.

Core loop:

```text
Open app
-> see today's plan
-> start training
-> listen or speak
-> get AI diagnosis
-> save phrases and weaknesses
-> next plan adapts
```

## 2. Daily Flow

## 2.0 First-Run Calibration

The first run must create enough signal for a useful first plan.

Collect only:

- current self-rated level
- daily target minutes
- primary goal: work, life, travel, video listening, or mixed
- microphone permission
- one short baseline listening task
- one short baseline speaking task

Output:

- initial level
- first weak chunks
- initial response latency
- first daily plan

Skip:

- long onboarding
- placement-test style exam
- account personalization survey

## 2.1 App Launch

User sees:

- today's total training time
- current level
- streak
- top 3 weaknesses
- one primary action: `Start Training`

User should understand within 5 seconds:

- what to do today
- why this task exists
- whether they are improving

No course catalog. No feed. No leaderboard.

## 2.2 Start Training

The app opens the first task in the daily plan.

Task order for MVP:

1. Listening Lab
2. Speaking Trainer
3. Phrase Review

Optional later:

- Shadowing Studio
- weekly challenge
- scenario roleplay

## 2.3 Listening Lab Flow

Purpose:

- train English-to-meaning processing
- expose real chunks, reductions, and connected speech

Flow:

```text
Task intro
-> First listen without subtitles
-> User recall
-> AI diagnosis
-> Replay with transcript/chunks
-> Save failures
-> Continue
```

Screen states:

1. Ready
   - task title
   - context
   - estimated duration
   - start button

2. First Listen
   - audio control only
   - no transcript
   - minimal timer/progress

3. Recall
   - prompt: "What did you understand?"
   - text or voice input
   - submit button

4. Diagnosis
   - comprehension score
   - missed meaning
   - missed chunks
   - reason: speed, chunk, connected speech, context

5. Replay
   - transcript appears
   - chunk highlights
   - short explanations

6. Save
   - listening failures saved
   - phrase candidates saved or suggested

## 2.4 Speaking Trainer Flow

Purpose:

- reduce response latency
- improve natural spoken expression

Flow:

```text
AI question
-> user records answer
-> transcription
-> scoring
-> natural rewrite
-> phrase activation
```

Screen states:

1. Prompt
   - one realistic question
   - optional context
   - short preparation countdown

2. Recording
   - waveform
   - elapsed time
   - stop button

3. Processing
   - transcription
   - scoring

4. Result
   - Fluency
   - Pronunciation
   - Naturalness
   - Grammar
   - response latency
   - one improved answer

5. Save
   - useful chunks saved
   - weakness updated

## 2.5 Phrase Review Flow

Purpose:

- turn passive recognition into active use

Flow:

```text
Due phrases
-> quick recognition
-> hear phrase in sentence
-> use phrase in answer
-> update phrase state
```

MVP review modes:

- recognize meaning
- listen and identify
- speak using the phrase

## 2.6 Session Completion Flow

After all tasks:

- show total training time
- show strongest improvement signal
- show today's main weakness
- show saved phrases
- show next review hint
- show what was saved into tomorrow's plan

The close screen should be calm:

> Done for today. Tomorrow will focus on connected speech and workplace small talk.

## 3. Weekly Flow

Once per week:

- summarize progress
- show top improving weakness
- show repeated blockers
- adjust target level

MVP can generate this from local aggregates and LLM summary.

## 4. Key UX Constraints

- Do not make the user choose from too many tasks.
- Do not show long explanations before training.
- Do not overcorrect grammar if meaning is clear.
- Do not shame the user with failure-heavy language.
- Do not make the interface playful or school-like.
- Do not bury today's task behind navigation.
- Support pause, resume, and partial completion.
- Every score must show evidence, reason, and next action.

## 5. Done Condition

The UX is good enough when a tired adult can open the app after work and complete a useful 25-minute training session without deciding what to study.
