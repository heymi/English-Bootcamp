# 02 UI Design

Product: English Bootcamp
Platform: desktop Web first, Expo iOS later
Reference style: Apple macOS System Utility

## 1. Visual Direction

English Bootcamp should feel like a serious native training utility, not an education toy.

Principles:

- large whitespace
- restrained color
- system typography
- small number of controls
- clear status feedback
- no game-like rewards
- no child-like illustration
- no dense course grid

The interface should feel quiet, focused, and premium.

The first implementation is web, but the visual language should still feel like a desktop utility: restrained, precise, and efficient.

## 2. App Structure

Recommended desktop web layout:

```text
Sidebar
├── Today
├── Listening
├── Speaking
├── Phrases
├── Weaknesses
└── Progress

Main Content
└── current task or selected view
```

Sidebar should stay narrow and native.

Primary command should live in the content area, not as a crowded toolbar.

## 3. Dashboard UI

Purpose:

- answer "What should I train today?"

Main sections:

1. Today Header
   - date
   - planned minutes
   - current streak
   - `Start Training` button

2. Training Plan
   - 2-4 rows
   - task type icon
   - duration
   - target weakness
   - status

3. Current Level
   - Listening
   - Speaking
   - Phrase Activation
   - Response Speed

4. Weakness Status
   - top 3 active weaknesses
   - severity
   - next training target

5. Progress Trend
   - 7-day chart
   - training minutes
   - listening score
   - speaking score

UI rules:

- one primary button
- no marketing copy
- no decorative hero
- no nested cards
- rows over cards where possible

## 4. Listening Lab UI

Screen states:

1. Ready
2. Listening
3. Recall
4. Diagnosis
5. Replay

Ready:

- task title
- context line
- difficulty
- estimated duration
- start button

Listening:

- large playback control
- progress ring or bar
- no transcript
- no distracting text

Recall:

- text area or voice answer
- prompt: "What did you understand?"
- submit button

Diagnosis:

- comprehension score
- missed chunks
- why missed
- one replay action

Replay:

- transcript with subtle chunk highlights
- short explanation per chunk
- save indicators

## 5. Speaking Trainer UI

Screen states:

1. Question
2. Recording
3. Processing
4. Result

Question:

- one prompt
- optional situation context
- countdown if enabled

Recording:

- waveform
- elapsed time
- stop button
- no extra controls

Result:

- four scores
- response latency
- original transcript
- improved answer
- saved chunks

Result hierarchy:

1. main score summary
2. one most important issue
3. better version
4. saved phrases

## 6. Phrase Brain UI

Purpose:

- show personal chunks, not words

Layout:

- phrase list
- status filter
- detail panel

Phrase row:

- phrase
- status
- Recognize / Hear / Use levels
- next review date

Detail:

- meaning
- example
- source session
- failure history
- use in speaking button

Avoid:

- dictionary-style pages
- long grammar explanations
- word-level definitions as primary content

## 7. Weakness UI

Purpose:

- show the user's training map

Sections:

- active weaknesses
- evidence
- related phrases
- trend
- next training

Tone:

- neutral
- factual
- coach-like

Example labels:

- "Connected speech is still hard at normal speed."
- "You recognize this phrase when reading but miss it in audio."
- "Your response starts slowly when explaining work topics."

Avoid:

- "bad"
- "failed"
- "wrong"
- shame-heavy copy

## 8. Result Page UI

Each completed task should end with:

- score summary
- strongest signal
- main weakness
- improved version or explanation
- saved phrase count
- continue button

Do not show all possible feedback. Show the feedback that changes the next training action.

## 9. Color and Typography

Use system defaults first.

Recommended:

- background: native window background
- surface: subtle grouped surface
- text: system primary/secondary
- accent: system blue or muted teal
- warning: restrained amber
- success: restrained green

Typography:

- system font
- compact labels
- readable 14-16px body equivalent
- no oversized hero typography inside tool screens

## 10. MVP UI Screens

Must design first:

1. Dashboard
2. First-Run Calibration
3. Listening Lab
4. Speaking Trainer
5. Phrase Brain
6. Session Result
7. Weakness Detail

## 11. MVP State Matrix

| Screen | Required states |
| --- | --- |
| First-Run Calibration | empty, microphone denied, baseline processing, retry |
| Dashboard | day-1 empty, loading plan, plan ready, partial completion, failed plan generation |
| Listening Lab | ready, playing, paused, recall, diagnosing, replay, TTS failed, AI retry |
| Speaking Trainer | prompt, recording, paused, transcribing, scoring, STT failed, transcript correction |
| Phrase Brain | empty, list, detail, edit phrase, review due, save failed |
| Weaknesses | empty, active weaknesses, evidence detail, improving, stale data |
| Session Result | complete, partial complete, saved to tomorrow, progress baseline |

Result-page rule:

```text
score -> evidence -> reason -> next action
```

Skipped for MVP:

- onboarding tour
- settings-heavy preferences
- marketing landing page
- achievement center
- social profile
