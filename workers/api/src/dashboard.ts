import {
  createRuleBasedDashboard,
  createSampleDailyPlan,
  createSevenDayDateKeys,
  type CalibrationResult,
  type DashboardState,
  type WeaknessKind
} from "@english-bootcamp/contracts";
import type { createRepository, PhraseMemoryRecord, ProgressRecord, UserRecord, WeaknessProfileRecord } from "./repository.ts";

type Repository = ReturnType<typeof createRepository>;

export async function createDashboardFromRepository(repository: Repository, userId: string, date = "2026-07-07"): Promise<DashboardState | null> {
  const user = await repository.getUser(userId);
  if (!user) {
    return null;
  }

  const activeWeaknessRecords = await repository.listActiveWeaknessProfiles(userId, 3);
  const duePhrases = await repository.listDuePhraseMemory(userId, date, 3);
  const progressRecords = await repository.listProgressDays(userId, startOfSevenDayWindow(date), date);
  const calibration = toCalibrationResult(user, activeWeaknessRecords[0], date);

  return createRuleBasedDashboard({
    calibration,
    activeWeaknesses: activeWeaknessRecords.map(toWeaknessTarget),
    date,
    duePhrases: duePhrases.map((phrase) => ({
      id: phrase.id,
      phrase: phrase.phrase,
      due: true,
      status: phrase.status
    })),
    progressDays: toSevenDayProgress(date, progressRecords),
    streakDay: calculateStreak(progressRecords)
  });
}

function toCalibrationResult(user: UserRecord, weakness: WeaknessProfileRecord | undefined, date: string): CalibrationResult {
  const initialWeakness = weakness ? toWeaknessTarget(weakness) : {
    id: null,
    kind: "baseline_unknown" as const,
    label: "Unknown baseline",
    status: "unknown" as const
  };

  return {
    userId: user.id,
    user: {
      id: user.id,
      nativeLanguage: "zh-CN",
      targetAccent: "mixed",
      currentLevel: normalizeLevel(user.currentLevel),
      dailyMinutes: user.dailyMinutes,
      startDate: date
    },
    baseline: {
      listeningPrompt: "Listen once without subtitles and write the main idea.",
      speakingPrompt: "Answer one practical question about your work or daily life.",
      initialWeakness,
      averageLatencyMs: 0
    },
    plan: createSampleDailyPlan(user.id, date)
  };
}

function toWeaknessTarget(weakness: WeaknessProfileRecord) {
  return {
    id: weakness.id,
    kind: normalizeWeaknessKind(weakness.type),
    label: weakness.label,
    status: "active" as const
  };
}

function normalizeWeaknessKind(type: string): WeaknessKind {
  if (
    type === "baseline_unknown" ||
    type === "microphone_permission" ||
    type === "phrase_due" ||
    type === "chunk_not_recognized" ||
    type === "speaking_latency"
  ) {
    return type;
  }

  return "baseline_unknown";
}

function normalizeLevel(level: string): CalibrationResult["user"]["currentLevel"] {
  if (level === "simple" || level === "intermediate" || level === "advanced") {
    return level;
  }

  return "intermediate";
}

function toSevenDayProgress(date: string, progressRecords: ProgressRecord[]) {
  const recordsByDate = new Map(progressRecords.map((progress) => [progress.date, progress]));
  return createSevenDayDateKeys(date).map((dayKey) => {
    const progress = recordsByDate.get(dayKey);

    return {
      date: dayKey,
      trainingMinutes: progress?.trainingMinutes ?? 0,
      listeningScore: progress?.listeningScore ?? 0,
      speakingScore: progress?.speakingScore ?? 0
    };
  });
}

function startOfSevenDayWindow(date: string) {
  return createSevenDayDateKeys(date)[0] ?? date;
}

function calculateStreak(progressRecords: ProgressRecord[]) {
  const trainedDays = progressRecords.filter((progress) => progress.trainingMinutes > 0).length;
  return Math.max(1, trainedDays);
}
