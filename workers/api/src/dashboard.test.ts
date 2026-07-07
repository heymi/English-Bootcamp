import test from "node:test";
import assert from "node:assert/strict";
import { createDashboardFromRepository } from "./dashboard.ts";

test("creates dashboard from persisted repository records", async () => {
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
          category: "listening",
          type: "chunk_not_recognized",
          label: "Missed common chunks",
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
          phrase: "figure out",
          meaning: "understand or solve",
          example: "Let's figure it out.",
          source: "listening",
          recognitionLevel: 1,
          hearingLevel: 1,
          usageLevel: 0,
          status: "weak",
          failCount: 1,
          successCount: 0,
          nextReviewAt: "2026-07-07T00:00:00.000Z",
          updatedAt: "2026-07-07T00:00:00.000Z"
        }
      ];
    },
    async listProgressDays() {
      return [
        {
          id: "progress_123",
          userId: "user_123",
          date: "2026-07-07",
          trainingMinutes: 20,
          listeningScore: 65,
          speakingScore: 70,
          activePhrases: 1,
          weakPhrases: 1,
          averageLatencyMs: 1800,
          streakDay: 1
        }
      ];
    }
  };

  const dashboard = await createDashboardFromRepository(repository as never, "user_123", "2026-07-07");

  assert.equal(dashboard?.userId, "user_123");
  assert.equal(dashboard?.topWeaknesses[0]?.kind, "chunk_not_recognized");
  assert.deepEqual(
    dashboard?.plan.tasks.map((task) => task.source),
    ["phrase", "weakness", "baseline"]
  );
  assert.equal(dashboard?.sevenDayBaseline[6]?.trainingMinutes, 20);
});

test("returns null when dashboard user does not exist", async () => {
  const repository = {
    async getUser() {
      return null;
    }
  };

  const dashboard = await createDashboardFromRepository(repository as never, "missing", "2026-07-07");

  assert.equal(dashboard, null);
});

test("prioritizes real session weakness over tied calibration weakness", async () => {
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
          id: "user_123-weakness-speaking-latency",
          userId: "user_123",
          category: "speaking",
          type: "speaking_latency",
          label: "Slow first response",
          evidenceCount: 1,
          severity: 3,
          lastSeenAt: "2026-07-07T00:01:00.000Z",
          nextTrainingAt: "2026-07-07T00:01:00.000Z",
          status: "active"
        },
        {
          id: "user_123-initial-weakness",
          userId: "user_123",
          category: "speaking",
          type: "microphone_permission",
          label: "Microphone permission",
          evidenceCount: 1,
          severity: 3,
          lastSeenAt: "2026-07-07T00:00:00.000Z",
          nextTrainingAt: "2026-07-07T00:00:00.000Z",
          status: "active"
        }
      ];
    },
    async listDuePhraseMemory() {
      return [];
    },
    async listProgressDays() {
      return [];
    }
  };

  const dashboard = await createDashboardFromRepository(repository as never, "user_123", "2026-07-07");

  assert.equal(dashboard?.topWeaknesses[0]?.kind, "speaking_latency");
  assert.equal(dashboard?.plan.tasks[0]?.targetWeakness.kind, "speaking_latency");
});
