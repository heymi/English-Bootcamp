import type { AgentResponse, PhraseBrainItem, PhraseReviewOutcome } from "@english-bootcamp/contracts";
import type { createRepository, PhraseMemoryRecord } from "./repository.ts";

type Repository = ReturnType<typeof createRepository>;

export async function listPhraseBrain(repository: Repository, userId: string): Promise<AgentResponse<PhraseBrainItem[]>> {
  const phrases = await repository.listPhraseMemory(userId, 50);

  return {
    ok: true,
    data: phrases.map(toPhraseBrainItem)
  };
}

export async function getPhraseBrainItem(repository: Repository, phraseId: string): Promise<AgentResponse<PhraseBrainItem>> {
  const phrase = await repository.getPhraseMemory(phraseId);
  if (!phrase) {
    return {
      ok: false,
      code: "not_found",
      error: "Phrase not found"
    };
  }

  return {
    ok: true,
    data: toPhraseBrainItem(phrase)
  };
}

export async function reviewPhrase(
  repository: Repository,
  input: { phraseId: string; outcome: PhraseReviewOutcome },
  now = "2026-07-07T00:00:00.000Z"
): Promise<AgentResponse<PhraseBrainItem>> {
  const phrase = await repository.getPhraseMemory(input.phraseId);
  if (!phrase) {
    return {
      ok: false,
      code: "not_found",
      error: "Phrase not found"
    };
  }

  const reviewed = schedulePhrase(phrase, input.outcome, now);
  await repository.upsertPhraseMemory(reviewed);

  return {
    ok: true,
    data: toPhraseBrainItem(reviewed)
  };
}

export function validatePhraseReview(value: unknown): AgentResponse<{ phraseId: string; outcome: PhraseReviewOutcome }> {
  if (!isRecord(value) || !isString(value.phraseId)) {
    return validationError("Phrase review requires phraseId");
  }

  if (value.outcome !== "success" && value.outcome !== "fail") {
    return validationError("Phrase review outcome must be success or fail");
  }

  return {
    ok: true,
    data: {
      phraseId: value.phraseId,
      outcome: value.outcome
    }
  };
}

function schedulePhrase(phrase: PhraseMemoryRecord, outcome: PhraseReviewOutcome, now: string): PhraseMemoryRecord {
  if (outcome === "fail") {
    return {
      ...phrase,
      failCount: phrase.failCount + 1,
      nextReviewAt: addDays(now, 1),
      status: "weak",
      updatedAt: now
    };
  }

  const successCount = phrase.successCount + 1;

  return {
    ...phrase,
    hearingLevel: Math.min(5, phrase.hearingLevel + 1),
    recognitionLevel: Math.min(5, phrase.recognitionLevel + 1),
    successCount,
    nextReviewAt: addDays(now, successCount >= 2 ? 7 : 3),
    status: successCount >= 2 ? "stable" : "review",
    updatedAt: now
  };
}

function toPhraseBrainItem(phrase: PhraseMemoryRecord): PhraseBrainItem {
  return {
    id: phrase.id,
    userId: phrase.userId,
    phrase: phrase.phrase,
    meaning: phrase.meaning,
    example: phrase.example,
    source: phrase.source,
    recognitionLevel: phrase.recognitionLevel,
    hearingLevel: phrase.hearingLevel,
    usageLevel: phrase.usageLevel,
    status: phrase.status,
    nextReviewAt: phrase.nextReviewAt
  };
}

function addDays(isoDateTime: string, days: number) {
  const date = new Date(isoDateTime);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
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
