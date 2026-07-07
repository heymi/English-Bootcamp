import {
  createSpeakingPrompt,
  type AgentResponse,
  type SpeakingCompletionInput,
  type SpeakingPrompt
} from "@english-bootcamp/contracts";
import type { createRepository } from "./repository.ts";

type Repository = ReturnType<typeof createRepository>;

export type PersistedSpeakingResult = {
  recordId: string;
  phraseIds: string[];
};

export async function persistSpeakingCompletion(
  repository: Repository,
  completion: SpeakingCompletionInput,
  now = "2026-07-07T00:00:00.000Z"
): Promise<PersistedSpeakingResult> {
  const recordId = `${completion.sessionId}-speaking-record`;
  const existingSession = await repository.getTrainingSession(completion.sessionId);

  if (!existingSession) {
    await repository.createTrainingSession({
      id: completion.sessionId,
      userId: completion.userId,
      type: "speaking",
      title: "Speaking Trainer",
      targetWeaknessIds: [],
      targetPhraseIds: [],
      durationSeconds: Math.max(1, Math.round(completion.responseLatencyMs / 1000)),
      score: averageScore(completion.scores),
      completedAt: now,
      createdAt: now
    });
  }

  await repository.createSpeakingRecord({
    id: recordId,
    userId: completion.userId,
    sessionId: completion.sessionId,
    prompt: completion.prompt,
    transcript: completion.transcript,
    audioR2Key: null,
    fluencyScore: completion.scores.fluency,
    pronunciationScore: completion.scores.pronunciation,
    naturalnessScore: completion.scores.naturalness,
    grammarScore: completion.scores.grammar,
    responseLatencyMs: completion.responseLatencyMs,
    improvedAnswer: completion.suggestedAnswer,
    createdAt: now
  });

  for (const weakness of completion.weaknesses) {
    if (weakness.kind !== "speaking_latency") {
      continue;
    }

    const weaknessId = `${completion.userId}-weakness-speaking-latency`;
    const existingWeakness = await repository.getWeaknessProfile(weaknessId);
    const evidenceCount = (existingWeakness?.evidenceCount ?? 0) + 1;

    await repository.upsertWeaknessProfile({
      id: weaknessId,
      userId: completion.userId,
      category: "speaking",
      type: "speaking_latency",
      label: "Slow first response",
      evidenceCount,
      severity: Math.min(5, Math.max(3, Math.ceil(completion.responseLatencyMs / 1200))),
      lastSeenAt: now,
      nextTrainingAt: now,
      status: "active"
    });
  }

  const phraseIds: string[] = [];

  for (const candidate of completion.phraseCandidates) {
    const phraseId = `${completion.userId}-phrase-${slugify(candidate.phrase)}`;

    await repository.upsertPhraseMemory({
      id: phraseId,
      userId: completion.userId,
      phrase: candidate.phrase,
      meaning: candidate.meaning,
      example: candidate.example,
      source: "speaking",
      recognitionLevel: 1,
      hearingLevel: 1,
      usageLevel: 0,
      status: "new",
      failCount: 0,
      successCount: 0,
      nextReviewAt: now,
      updatedAt: now
    });

    phraseIds.push(phraseId);
  }

  return {
    recordId,
    phraseIds
  };
}

function averageScore(scores: SpeakingCompletionInput["scores"]) {
  return Math.round((scores.fluency + scores.pronunciation + scores.naturalness + scores.grammar) / 4);
}

export function createSpeakingPromptResponse(userId: string, date?: string): AgentResponse<SpeakingPrompt> {
  return {
    ok: true,
    data: createSpeakingPrompt(userId, date)
  };
}

export function validateSpeakingCompletion(value: unknown): AgentResponse<SpeakingCompletionInput> {
  if (!isRecord(value)) {
    return validationError("Speaking completion must be an object");
  }

  if (!isString(value.userId) || !isString(value.sessionId) || !isString(value.promptId)) {
    return validationError("Speaking completion requires userId, sessionId, and promptId");
  }

  if (!isString(value.prompt) || !isString(value.transcript) || !isString(value.suggestedAnswer)) {
    return validationError("Speaking completion requires prompt, transcript, and suggestedAnswer");
  }

  if (typeof value.responseLatencyMs !== "number" || value.responseLatencyMs < 0) {
    return validationError("Speaking completion requires responseLatencyMs");
  }

  if (!isScores(value.scores)) {
    return validationError("Speaking completion scores are invalid");
  }

  if (!Array.isArray(value.weaknesses) || !value.weaknesses.every(isWeaknessTarget)) {
    return validationError("Speaking completion weaknesses are invalid");
  }

  if (!Array.isArray(value.phraseCandidates) || !value.phraseCandidates.every(isPhraseCandidate)) {
    return validationError("Speaking completion phraseCandidates are invalid");
  }

  return {
    ok: true,
    data: {
      promptId: value.promptId,
      userId: value.userId,
      sessionId: value.sessionId,
      prompt: value.prompt,
      transcript: value.transcript,
      responseLatencyMs: Math.round(value.responseLatencyMs),
      scores: value.scores,
      weaknesses: value.weaknesses,
      suggestedAnswer: value.suggestedAnswer,
      phraseCandidates: value.phraseCandidates,
      audioBase64: isString(value.audioBase64) ? value.audioBase64 : undefined
    }
  };
}

function isScores(value: unknown): value is SpeakingCompletionInput["scores"] {
  return (
    isRecord(value) &&
    isScore(value.fluency) &&
    isScore(value.pronunciation) &&
    isScore(value.naturalness) &&
    isScore(value.grammar)
  );
}

function isWeaknessTarget(value: unknown) {
  return (
    isRecord(value) &&
    (isString(value.id) || value.id === null) &&
    isString(value.kind) &&
    isString(value.label) &&
    (value.status === "unknown" || value.status === "active")
  );
}

function isPhraseCandidate(value: unknown) {
  return (
    isRecord(value) &&
    isString(value.phrase) &&
    isString(value.meaning) &&
    isString(value.example)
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

function isScore(value: unknown) {
  return typeof value === "number" && value >= 0 && value <= 100;
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
