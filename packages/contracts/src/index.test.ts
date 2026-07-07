import test from "node:test";
import assert from "node:assert/strict";
import { CONTRACT_VERSION, createSampleDailyPlan } from "./index.js";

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
    label: "Unknown baseline",
    status: "unknown"
  });
});
