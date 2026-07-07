import test from "node:test";
import assert from "node:assert/strict";
import { createListeningExercise, diagnoseListeningRecall } from "@english-bootcamp/contracts";
import api from "./index.ts";
import { persistListeningCompletion, validateListeningCompletion } from "./listening.ts";

test("persists missed listening chunks as phrase memory and listening failures", async () => {
  const phrases: unknown[] = [];
  const failures: unknown[] = [];
  const sessions: unknown[] = [];
  const weaknesses: unknown[] = [];
  const repository = {
    async getTrainingSession() {
      return null;
    },
    async createTrainingSession(session: unknown) {
      sessions.push(session);
      return session;
    },
    async upsertPhraseMemory(phrase: unknown) {
      phrases.push(phrase);
      return phrase;
    },
    async createListeningFailure(failure: unknown) {
      failures.push(failure);
      return failure;
    },
    async getWeaknessProfile() {
      return null;
    },
    async upsertWeaknessProfile(weakness: unknown) {
      weaknesses.push(weakness);
      return weakness;
    }
  };
  const exercise = createListeningExercise("user_123", "2026-07-07");
  const diagnosis = diagnoseListeningRecall(exercise, "The client moved the deadline.");
  const persisted = await persistListeningCompletion(repository as never, {
    ...diagnosis,
    sessionId: "session_123"
  });

  assert.deepEqual(persisted.phraseIds, ["user_123-phrase-figure-out"]);
  assert.deepEqual(persisted.failureIds, ["session_123-failure-figure-out"]);
  assert.equal(sessions.length, 1);
  assert.equal(phrases.length, 1);
  assert.equal(failures.length, 1);
  assert.equal(weaknesses.length, 1);
  assert.match(JSON.stringify(sessions[0]), /listening/);
  assert.match(JSON.stringify(phrases[0]), /figure out/);
  assert.match(JSON.stringify(failures[0]), /chunk_not_recognized/);
  assert.match(JSON.stringify(weaknesses[0]), /Missed spoken chunks/);
});

test("validates listening completion payloads", () => {
  const exercise = createListeningExercise("user_123", "2026-07-07");
  const diagnosis = diagnoseListeningRecall(exercise, "The client moved the deadline.");

  assert.equal(validateListeningCompletion({ ...diagnosis, sessionId: "session_123" }).ok, true);
  assert.equal(validateListeningCompletion({ ...diagnosis, missedChunks: [{}], sessionId: "session_123" }).ok, false);
});

test("listening completion handles invalid JSON", async () => {
  const response = await api.fetch(new Request("https://api.test/listening/complete", {
    body: "{bad json",
    method: "POST"
  }), {});
  const payload = await response.json() as { ok: boolean; code: string };

  assert.equal(response.status, 400);
  assert.equal(payload.ok, false);
  assert.equal(payload.code, "invalid_json");
});

test("listening script only responds to GET", async () => {
  const response = await api.fetch(new Request("https://api.test/listening/script", {
    method: "POST"
  }), {});
  const payload = await response.json() as { ok: boolean; error: string };

  assert.equal(response.status, 404);
  assert.equal(payload.ok, false);
  assert.equal(payload.error, "Not found");
});
