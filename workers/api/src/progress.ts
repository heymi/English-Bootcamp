import type { AgentResponse, SessionResultSummary } from "@english-bootcamp/contracts";
import { createDashboardFromRepository } from "./dashboard.ts";
import type { createRepository } from "./repository.ts";

type Repository = ReturnType<typeof createRepository>;

export async function completeDayProgress(
  repository: Repository,
  userId: string,
  date = "2026-07-07"
): Promise<AgentResponse<SessionResultSummary>> {
  const dashboard = await createDashboardFromRepository(repository, userId, date);
  if (!dashboard) {
    return {
      ok: false,
      code: "not_found",
      error: "User not found"
    };
  }

  const duePhrases = await repository.listDuePhraseMemory(userId, date, 50);
  const activeWeaknesses = await repository.listActiveWeaknessProfiles(userId, 3);
  const totalMinutes = dashboard.plan.tasks.reduce((sum, task) => sum + task.durationMinutes, 0);
  const mainWeakness = activeWeaknesses[0]?.label ?? dashboard.topWeaknesses[0]?.label ?? "No active weakness";
  const strongestSignal = duePhrases[0]
    ? `Saved chunk: ${duePhrases[0].phrase}`
    : activeWeaknesses[0]
      ? `Weakness: ${activeWeaknesses[0].label}`
      : "Baseline completed";
  const summary: SessionResultSummary = {
    userId,
    date,
    totalMinutes,
    strongestSignal,
    mainWeakness,
    savedPhraseCount: duePhrases.length,
    tomorrowHint: duePhrases[0]
      ? `Start with "${duePhrases[0].phrase}" tomorrow.`
      : `Keep pressure on ${mainWeakness}.`
  };

  await repository.upsertProgress({
    id: `${userId}-${date}`,
    userId,
    date,
    trainingMinutes: totalMinutes,
    listeningScore: scoreFromWeakness(activeWeaknesses, "listening"),
    speakingScore: scoreFromWeakness(activeWeaknesses, "speaking"),
    activePhrases: duePhrases.length,
    weakPhrases: duePhrases.filter((phrase) => phrase.status === "weak").length,
    averageLatencyMs: activeWeaknesses.some((weakness) => weakness.type === "speaking_latency") ? 2800 : 1500,
    streakDay: Math.max(1, dashboard.streakDay)
  });

  return {
    ok: true,
    data: summary
  };
}

export function validateCompleteDay(value: unknown): AgentResponse<{ userId: string; date?: string }> {
  if (!isRecord(value) || !isString(value.userId)) {
    return {
      ok: false,
      code: "validation_error",
      error: "Complete day requires userId"
    };
  }

  return {
    ok: true,
    data: {
      userId: value.userId,
      date: isString(value.date) ? value.date : undefined
    }
  };
}

function scoreFromWeakness(weaknesses: Awaited<ReturnType<Repository["listActiveWeaknessProfiles"]>>, category: "listening" | "speaking") {
  const weakness = weaknesses.find((item) => item.category === category);
  return weakness ? Math.max(50, 100 - weakness.severity * 10) : 80;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}
