import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createSpeakingPrompt, evaluateSpeakingAnswer } from "@english-bootcamp/contracts";
import api from "./index.ts";
import { createRepository } from "./repository.ts";
import { persistSpeakingCompletion, validateSpeakingCompletion } from "./speaking.ts";

test("persists speaking result and phrase candidates", async () => {
  const records: unknown[] = [];
  const phrases: unknown[] = [];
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
    async createSpeakingRecord(record: unknown) {
      records.push(record);
      return record;
    },
    async upsertPhraseMemory(phrase: unknown) {
      phrases.push(phrase);
      return phrase;
    },
    async getWeaknessProfile() {
      return null;
    },
    async upsertWeaknessProfile(weakness: unknown) {
      weaknesses.push(weakness);
      return weakness;
    }
  };
  const prompt = createSpeakingPrompt("user_123", "2026-07-07");
  const evaluation = evaluateSpeakingAnswer(prompt, "I explained the decision and checked the concern.", 2800);
  const persisted = await persistSpeakingCompletion(repository as never, {
    ...evaluation,
    sessionId: "user_123-baseline-speaking"
  });

  assert.equal(persisted.recordId, "user_123-baseline-speaking-speaking-record");
  assert.deepEqual(persisted.phraseIds, ["user_123-phrase-what-i-usually-do-is"]);
  assert.equal(sessions.length, 1);
  assert.equal(records.length, 1);
  assert.equal(phrases.length, 1);
  assert.equal(weaknesses.length, 1);
  assert.match(JSON.stringify(sessions[0]), /speaking/);
  assert.match(JSON.stringify(records[0]), /improvedAnswer/);
  assert.match(JSON.stringify(phrases[0]), /what I usually do is/);
  assert.match(JSON.stringify(weaknesses[0]), /Slow first response/);
});

test("validates speaking completion payloads", () => {
  const prompt = createSpeakingPrompt("user_123", "2026-07-07");
  const evaluation = evaluateSpeakingAnswer(prompt, "I explained the decision and checked the concern.", 1200);

  assert.equal(validateSpeakingCompletion({ ...evaluation, sessionId: "user_123-baseline-speaking" }).ok, true);
  assert.equal(validateSpeakingCompletion({ ...evaluation, scores: { fluency: 101 }, sessionId: "user_123-baseline-speaking" }).ok, false);
});

test("persists dynamic speaking sessions through the repository schema", async () => {
  const db = createSqliteD1Database();
  const repository = createRepository(db as never);
  const prompt = createSpeakingPrompt("user_123", "2026-07-07");
  const evaluation = evaluateSpeakingAnswer(prompt, "I explained the decision and checked the concern.", 2800);

  await repository.createUser({
    id: "user_123",
    nativeLanguage: "zh-CN",
    targetAccent: "mixed",
    currentLevel: "intermediate",
    dailyMinutes: 25,
    startDate: "2026-07-07",
    createdAt: "2026-07-07T00:00:00.000Z"
  });
  await persistSpeakingCompletion(repository, {
    ...evaluation,
    sessionId: "user_123-weakness-speaking_latency"
  });

  assert.equal((await repository.getTrainingSession("user_123-weakness-speaking_latency"))?.type, "speaking");
  assert.equal((await repository.getSpeakingRecord("user_123-weakness-speaking_latency-speaking-record"))?.fluencyScore, evaluation.scores.fluency);
  assert.equal((await repository.getPhraseMemory("user_123-phrase-what-i-usually-do-is"))?.source, "speaking");

  db.close();
});

test("repository weights real speaking weaknesses ahead of tied calibration weakness", async () => {
  const db = createSqliteD1Database();
  const repository = createRepository(db as never);

  await repository.createUser({
    id: "user_123",
    nativeLanguage: "zh-CN",
    targetAccent: "mixed",
    currentLevel: "intermediate",
    dailyMinutes: 25,
    startDate: "2026-07-07",
    createdAt: "2026-07-07T00:00:00.000Z"
  });
  await repository.upsertWeaknessProfile({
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
  });
  await repository.upsertWeaknessProfile({
    id: "user_123-weakness-speaking-latency",
    userId: "user_123",
    category: "speaking",
    type: "speaking_latency",
    label: "Slow first response",
    evidenceCount: 1,
    severity: 3,
    lastSeenAt: "2026-07-07T00:00:00.000Z",
    nextTrainingAt: "2026-07-07T00:00:00.000Z",
    status: "active"
  });

  const weaknesses = await repository.listActiveWeaknessProfiles("user_123", 2);

  assert.equal(weaknesses[0]?.type, "speaking_latency");
  db.close();
});

function createSqliteD1Database() {
  const migration = readFileSync(new URL("../migrations/0001_initial.sql", import.meta.url), "utf8");
  const db = new DatabaseSync(":memory:");

  db.exec(migration);

  return {
    close() {
      db.close();
    },
    prepare(sql: string) {
      return {
        bind(...values: unknown[]) {
          const statement = db.prepare(sql);

          return {
            async run() {
              statement.run(...values);
              return {};
            },
            async first<T>() {
              return statement.get(...values) as T | null;
            },
            async all<T>() {
              return {
                results: statement.all(...values) as T[]
              };
            }
          };
        }
      };
    }
  };
}

test("returns speaking prompt from worker route", async () => {
  const response = await api.fetch(new Request("https://api.test/speaking/prompt?userId=user_123", {
    method: "GET"
  }), {});
  const payload = await response.json() as { ok: boolean; data: { userId: string; question: string } };

  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.data.userId, "user_123");
  assert.match(payload.data.question, /decision/);
});

test("speaking completion handles invalid JSON", async () => {
  const response = await api.fetch(new Request("https://api.test/speaking/complete", {
    body: "{bad json",
    method: "POST"
  }), {});
  const payload = await response.json() as { ok: boolean; code: string };

  assert.equal(response.status, 400);
  assert.equal(payload.ok, false);
  assert.equal(payload.code, "invalid_json");
});
