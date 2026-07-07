import {
  createListeningExercise,
  type AgentResponse,
  type ListeningCompletionInput,
  type ListeningExercise
} from "@english-bootcamp/contracts";
import type { createRepository } from "./repository.ts";

type Repository = ReturnType<typeof createRepository>;

export type PersistedListeningResult = {
  phraseIds: string[];
  failureIds: string[];
};

export async function persistListeningCompletion(
  repository: Repository,
  completion: ListeningCompletionInput,
  now = "2026-07-07T00:00:00.000Z"
): Promise<PersistedListeningResult> {
  const phraseIds: string[] = [];
  const failureIds: string[] = [];
  const existingSession = await repository.getTrainingSession(completion.sessionId);

  if (!existingSession) {
    await repository.createTrainingSession({
      id: completion.sessionId,
      userId: completion.userId,
      type: "listening",
      title: "Listening Lab",
      targetWeaknessIds: [],
      targetPhraseIds: [],
      durationSeconds: 0,
      score: completion.missedChunks.length === 0 ? 100 : Math.max(40, 100 - completion.missedChunks.length * 20),
      completedAt: now,
      createdAt: now
    });
  }

  if (completion.missedChunks.length > 0) {
    const weaknessId = `${completion.userId}-weakness-chunk-not-recognized`;
    const existingWeakness = await repository.getWeaknessProfile(weaknessId);
    const evidenceCount = (existingWeakness?.evidenceCount ?? 0) + completion.missedChunks.length;

    await repository.upsertWeaknessProfile({
      id: weaknessId,
      userId: completion.userId,
      category: "listening",
      type: "chunk_not_recognized",
      label: "Missed spoken chunks",
      evidenceCount,
      severity: Math.min(5, Math.max(3, evidenceCount)),
      lastSeenAt: now,
      nextTrainingAt: now,
      status: "active"
    });
  }

  for (const chunk of completion.missedChunks) {
    const phraseId = `${completion.userId}-phrase-${slugify(chunk.phrase)}`;
    const failureId = `${completion.sessionId}-failure-${slugify(chunk.phrase)}`;

    await repository.upsertPhraseMemory({
      id: phraseId,
      userId: completion.userId,
      phrase: chunk.phrase,
      meaning: chunk.reason,
      example: chunk.evidence,
      source: "listening",
      recognitionLevel: 1,
      hearingLevel: 0,
      usageLevel: 0,
      status: "weak",
      failCount: 1,
      successCount: 0,
      nextReviewAt: now,
      updatedAt: now
    });

    await repository.createListeningFailure({
      id: failureId,
      userId: completion.userId,
      sessionId: completion.sessionId,
      phraseId,
      transcript: completion.transcript,
      userRecall: completion.userRecall,
      failureType: "chunk_not_recognized",
      explanation: chunk.reason,
      severity: chunk.severity,
      audioStartMs: null,
      audioEndMs: null,
      createdAt: now
    });

    phraseIds.push(phraseId);
    failureIds.push(failureId);
  }

  return {
    phraseIds,
    failureIds
  };
}

export function createListeningScriptResponse(userId: string, date?: string): AgentResponse<ListeningExercise> {
  return {
    ok: true,
    data: createListeningExercise(userId, date)
  };
}

export function validateListeningCompletion(value: unknown): AgentResponse<ListeningCompletionInput> {
  if (!isRecord(value)) {
    return validationError("Listening completion must be an object");
  }

  if (!isString(value.userId) || !isString(value.sessionId) || !isString(value.exerciseId)) {
    return validationError("Listening completion requires userId, sessionId, and exerciseId");
  }

  if (!isString(value.transcript) || !isString(value.userRecall)) {
    return validationError("Listening completion requires transcript and userRecall");
  }

  if (!Array.isArray(value.missedChunks) || !value.missedChunks.every(isListeningChunkDiagnosis)) {
    return validationError("Listening completion missedChunks are invalid");
  }

  return {
    ok: true,
    data: {
      exerciseId: value.exerciseId,
      userId: value.userId,
      sessionId: value.sessionId,
      transcript: value.transcript,
      userRecall: value.userRecall,
      missedChunks: value.missedChunks
    }
  };
}

function isListeningChunkDiagnosis(value: unknown) {
  return (
    isRecord(value) &&
    isString(value.phrase) &&
    isString(value.evidence) &&
    isString(value.reason) &&
    isString(value.nextAction) &&
    typeof value.severity === "number" &&
    value.severity >= 1 &&
    value.severity <= 5
  );
}

function validationError(error: string): AgentResponse<never> {
  return {
    ok: false,
    code: "validation_error",
    error
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
