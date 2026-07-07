import test from "node:test";
import assert from "node:assert/strict";
import { listPhraseBrain, reviewPhrase, validatePhraseReview } from "./phraseBrain.ts";

test("lists saved phrases for phrase brain", async () => {
  const repository = {
    async listPhraseMemory() {
      return [
        {
          id: "phrase_123",
          userId: "user_123",
          phrase: "figure out",
          meaning: "understand or solve",
          example: "Let's figure it out.",
          source: "listening",
          recognitionLevel: 1,
          hearingLevel: 0,
          usageLevel: 0,
          status: "weak",
          failCount: 1,
          successCount: 0,
          nextReviewAt: "2026-07-07T00:00:00.000Z",
          updatedAt: "2026-07-07T00:00:00.000Z"
        }
      ];
    }
  };
  const response = await listPhraseBrain(repository as never, "user_123");

  assert.equal(response.ok, true);
  assert.equal(response.ok ? response.data[0]?.phrase : "", "figure out");
});

test("schedules phrase review outcomes", async () => {
  let saved: unknown = null;
  const repository = {
    async getPhraseMemory() {
      return {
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
        successCount: 1,
        nextReviewAt: "2026-07-07T00:00:00.000Z",
        updatedAt: "2026-07-07T00:00:00.000Z"
      };
    },
    async upsertPhraseMemory(phrase: unknown) {
      saved = phrase;
      return phrase;
    }
  };
  const response = await reviewPhrase(repository as never, {
    outcome: "success",
    phraseId: "phrase_123"
  });

  assert.equal(response.ok, true);
  assert.match(JSON.stringify(saved), /stable/);
  assert.match(response.ok ? response.data.nextReviewAt : "", /2026-07-14/);
});

test("validates phrase review payloads", () => {
  assert.equal(validatePhraseReview({ phraseId: "phrase_123", outcome: "success" }).ok, true);
  assert.equal(validatePhraseReview({ phraseId: "phrase_123", outcome: "maybe" }).ok, false);
});
