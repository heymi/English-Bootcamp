import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTRACT_VERSION,
  createCalibrationResult,
  createListeningExercise,
  createSpeakingPrompt,
  createRuleBasedDashboard,
  createSampleDailyPlan,
  diagnoseListeningRecall,
  evaluateSpeakingAnswer,
  validateAiFeedback,
  validateSttInput,
  validateTtsInput
} from "./index.ts";

test("sample daily plan starts the baseline training loop", () => {
  const plan = createSampleDailyPlan("user_123", "2026-07-07");

  assert.equal(CONTRACT_VERSION, "2026-07-07");
  assert.equal(plan.userId, "user_123");
  assert.equal(plan.totalMinutes, 20);
  assert.deepEqual(
    plan.tasks.map((task) => task.type),
    ["listening", "speaking"]
  );
  assert.deepEqual(plan.tasks[0]?.targetWeakness, {
    id: null,
    kind: "baseline_unknown",
    label: "Unknown baseline",
    status: "unknown"
  });
});

test("first-run calibration creates enough baseline data for a first plan", () => {
  const result = createCalibrationResult(
    {
      level: "intermediate",
      dailyMinutes: 25,
      goal: "work",
      microphoneStatus: "granted"
    },
    "2026-07-07"
  );

  assert.equal(result.user.nativeLanguage, "zh-CN");
  assert.equal(result.user.dailyMinutes, 25);
  assert.equal(result.baseline.averageLatencyMs, 1800);
  assert.deepEqual(
    result.plan.tasks.map((task) => task.type),
    ["listening", "speaking"]
  );
});

test("first-run calibration keeps permission denial recoverable", () => {
  const result = createCalibrationResult(
    {
      level: "simple",
      dailyMinutes: 15,
      goal: "mixed",
      microphoneStatus: "denied"
    },
    "2026-07-07"
  );

  assert.equal(result.baseline.initialWeakness.label, "Microphone permission");
  assert.equal(result.baseline.initialWeakness.kind, "microphone_permission");
  assert.equal(result.baseline.averageLatencyMs, 0);
});

test("rule-based dashboard prioritizes due phrases and active weaknesses", () => {
  const calibration = createCalibrationResult(
    {
      level: "intermediate",
      dailyMinutes: 25,
      goal: "work",
      microphoneStatus: "granted"
    },
    "2026-07-07"
  );
  const dashboard = createRuleBasedDashboard({
    calibration,
    activeWeaknesses: [
      {
        id: "weakness_1",
        kind: "chunk_not_recognized",
        label: "Missed common chunks",
        status: "active"
      }
    ],
    completedTaskIds: ["phrase-phrase_1"],
    duePhrases: [
      {
        id: "phrase_1",
        phrase: "figure out",
        due: true,
        status: "weak"
      }
    ]
  });

  assert.equal(dashboard.plan.totalMinutes, 25);
  assert.deepEqual(
    dashboard.plan.tasks.map((task) => task.source),
    ["phrase", "weakness", "baseline"]
  );
  assert.equal(dashboard.plan.tasks[0]?.status, "complete");
  assert.equal(dashboard.plan.tasks[1]?.targetWeakness.kind, "chunk_not_recognized");
  assert.equal(dashboard.topWeaknesses[0]?.label, "Missed common chunks");
});

test("rule-based dashboard handles day-one empty states", () => {
  const calibration = createCalibrationResult(
    {
      level: "simple",
      dailyMinutes: 20,
      goal: "mixed",
      microphoneStatus: "denied"
    },
    "2026-07-07"
  );
  const dashboard = createRuleBasedDashboard({ calibration });

  assert.equal(dashboard.streakDay, 1);
  assert.equal(dashboard.sevenDayBaseline.length, 7);
  assert.equal(dashboard.sevenDayBaseline[6]?.date, "2026-07-07");
  assert.equal(dashboard.topWeaknesses[0]?.kind, "microphone_permission");
  assert.equal(dashboard.plan.tasks.find((task) => task.status === "pending")?.id, "weakness-microphone_permission");
});

test("agent feedback validates before persistence", () => {
  const result = validateAiFeedback({
    sessionId: "session_123",
    userId: "user_123",
    modality: "speaking",
    transcript: "I solve product problems.",
    scores: {
      fluency: 72,
      pronunciation: 70,
      naturalness: 68,
      grammar: 80
    },
    weaknesses: [
      {
        id: "weakness_123",
        kind: "speaking_latency",
        label: "Slow first response",
        status: "active"
      }
    ],
    suggestedAnswer: "I usually work through product problems with the team."
  });

  assert.equal(result.ok, true);
});

test("invalid agent feedback returns recoverable validation error", () => {
  const result = validateAiFeedback({
    sessionId: "session_123",
    userId: "user_123",
    modality: "speaking",
    transcript: "I solve product problems.",
    scores: {
      fluency: 120,
      pronunciation: 70,
      naturalness: 68,
      grammar: 80
    },
    weaknesses: [],
    suggestedAnswer: "I usually work through product problems with the team."
  });

  assert.equal(result.ok, false);
  assert.equal(result.code, "validation_error");
});

test("speech adapter inputs validate", () => {
  assert.equal(validateTtsInput({ text: "What are you up to?", format: "mp3" }).ok, true);
  assert.equal(validateSttInput({ audioUrl: "https://example.com/audio.webm", language: "en" }).ok, true);
  assert.equal(validateTtsInput({ text: "" }).ok, false);
  assert.equal(validateSttInput({ language: "en" }).ok, false);
});

test("listening exercise diagnoses missed chunks", () => {
  const exercise = createListeningExercise("user_123", "2026-07-07");
  const diagnosis = diagnoseListeningRecall(exercise, "The client changed the deadline.");

  assert.equal(exercise.targetPhrase, "figure out");
  assert.equal(diagnosis.missedChunks.length, 1);
  assert.equal(diagnosis.missedChunks[0]?.phrase, "figure out");
  assert.match(diagnosis.missedChunks[0]?.reason ?? "", /chunk/);
});

test("listening exercise has no missed chunk when recall includes the target phrase", () => {
  const exercise = createListeningExercise("user_123", "2026-07-07");
  const diagnosis = diagnoseListeningRecall(exercise, "They tried to figure out why the deadline moved.");

  assert.equal(diagnosis.missedChunks.length, 0);
});

test("speaking evaluation scores latency and suggests a reusable phrase", () => {
  const prompt = createSpeakingPrompt("user_123", "2026-07-07");
  const evaluation = evaluateSpeakingAnswer(prompt, "I explained the decision to my team and checked their concerns.", 3200);

  assert.equal(prompt.question.includes("decision"), true);
  assert.equal(evaluation.responseLatencyMs, 3200);
  assert.equal(evaluation.weaknesses[0]?.kind, "speaking_latency");
  assert.equal(evaluation.phraseCandidates[0]?.phrase, "what I usually do is");
  assert.equal(evaluation.scores.fluency < evaluation.scores.pronunciation, true);
});
