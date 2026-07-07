import type { CalibrationResult } from "@english-bootcamp/contracts";
import type { createRepository } from "./repository.ts";

type Repository = ReturnType<typeof createRepository>;

export type PersistedCalibrationResult = {
  userId: string;
  weaknessId: string;
  sessionIds: string[];
  progressId: string;
};

export async function persistCalibrationResult(
  repository: Repository,
  calibration: CalibrationResult,
  now = `${calibration.user.startDate}T00:00:00.000Z`
): Promise<PersistedCalibrationResult> {
  const userId = calibration.user.id;
  const weaknessId = `${userId}-initial-weakness`;
  const progressId = `${userId}-${calibration.user.startDate}`;

  const existingUser = await repository.getUser(userId);
  if (!existingUser) {
    await repository.createUser({
      id: userId,
      nativeLanguage: calibration.user.nativeLanguage,
      targetAccent: calibration.user.targetAccent,
      currentLevel: calibration.user.currentLevel,
      dailyMinutes: calibration.user.dailyMinutes,
      startDate: calibration.user.startDate,
      createdAt: now
    });
  }

  await repository.upsertWeaknessProfile({
    id: weaknessId,
    userId,
    category: calibration.baseline.initialWeakness.kind === "microphone_permission" ? "speaking" : "listening",
    type: calibration.baseline.initialWeakness.kind,
    label: calibration.baseline.initialWeakness.label,
    evidenceCount: 1,
    severity: calibration.baseline.initialWeakness.kind === "microphone_permission" ? 3 : 1,
    lastSeenAt: now,
    nextTrainingAt: now,
    status: "active"
  });

  const sessionIds: string[] = [];

  for (const task of calibration.plan.tasks) {
    const sessionId = `${userId}-${task.id}`;
    sessionIds.push(sessionId);

    const existingSession = await repository.getTrainingSession(sessionId);
    if (existingSession) {
      continue;
    }

    await repository.createTrainingSession({
      id: sessionId,
      userId,
      type: task.type === "phrase-review" ? "review" : task.type,
      title: task.title,
      targetWeaknessIds: [weaknessId],
      targetPhraseIds: [],
      durationSeconds: task.durationMinutes * 60,
      score: null,
      completedAt: null,
      createdAt: now
    });
  }

  await repository.upsertProgress({
    id: progressId,
    userId,
    date: calibration.user.startDate,
    trainingMinutes: 0,
    listeningScore: 0,
    speakingScore: 0,
    activePhrases: 0,
    weakPhrases: 0,
    averageLatencyMs: calibration.baseline.averageLatencyMs,
    streakDay: 0
  });

  return {
    userId,
    weaknessId,
    sessionIds,
    progressId
  };
}
