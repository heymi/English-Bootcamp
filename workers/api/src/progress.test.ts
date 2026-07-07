import test from "node:test";
import assert from "node:assert/strict";
import { completeDayProgress, validateCompleteDay } from "./progress.ts";

test("completes day progress and returns session result summary", async () => {
  let savedProgress: unknown = null;
  const repository = {
    async getUser() {
      return {
        id: "user_123",
        nativeLanguage: "zh-CN",
        targetAccent: "mixed",
        currentLevel: "intermediate",
        dailyMinutes: 25,
        startDate: "2026-07-07",
        createdAt: "2026-07-07T00:00:00.000Z"
      };
    },
    async listActiveWeaknessProfiles() {
      return [
        {
          id: "weakness_123",
          userId: "user_123",
          category: "speaking",
          type: "speaking_latency",
          label: "Slow first response",
          evidenceCount: 2,
          severity: 3,
          lastSeenAt: "2026-07-07T00:00:00.000Z",
          nextTrainingAt: "2026-07-07T00:00:00.000Z",
          status: "active"
        }
      ];
    },
    async listDuePhraseMemory() {
      return [
        {
          id: "phrase_123",
          userId: "user_123",
          phrase: "what I usually do is",
          meaning: "natural starter",
          example: "What I usually do is clarify the goal.",
          source: "speaking",
          recognitionLevel: 1,
          hearingLevel: 1,
          usageLevel: 0,
          status: "new",
          failCount: 0,
          successCount: 0,
          nextReviewAt: "2026-07-07T00:00:00.000Z",
          updatedAt: "2026-07-07T00:00:00.000Z"
        }
      ];
    },
    async listProgressDays() {
      return [];
    },
    async upsertProgress(progress: unknown) {
      savedProgress = progress;
      return progress;
    }
  };
  const response = await completeDayProgress(repository as never, "user_123", "2026-07-07");

  assert.equal(response.ok, true);
  assert.equal(response.ok ? response.data.savedPhraseCount : 0, 1);
  assert.match(response.ok ? response.data.tomorrowHint : "", /what I usually do is/);
  assert.match(JSON.stringify(savedProgress), /trainingMinutes/);
});

test("validates complete day payloads", () => {
  assert.equal(validateCompleteDay({ userId: "user_123" }).ok, true);
  assert.equal(validateCompleteDay({}).ok, false);
});
