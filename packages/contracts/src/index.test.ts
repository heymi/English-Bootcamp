import test from "node:test";
import assert from "node:assert/strict";
import { CONTRACT_VERSION, createCalibrationResult, createSampleDailyPlan } from "./index.ts";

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
