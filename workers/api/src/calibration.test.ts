import test from "node:test";
import assert from "node:assert/strict";
import { createCalibrationResult } from "@english-bootcamp/contracts";
import { persistCalibrationResult } from "./calibration.ts";

test("persists first-run calibration records idempotently", async () => {
  const createdUsers = new Map<string, unknown>();
  const createdSessions = new Map<string, unknown>();
  const upsertedWeaknesses: unknown[] = [];
  const upsertedProgress: unknown[] = [];
  const repository = {
    async getUser(id: string) {
      return createdUsers.get(id) ?? null;
    },
    async createUser(user: { id: string }) {
      createdUsers.set(user.id, user);
      return user;
    },
    async getTrainingSession(id: string) {
      return createdSessions.get(id) ?? null;
    },
    async createTrainingSession(session: { id: string }) {
      createdSessions.set(session.id, session);
      return session;
    },
    async upsertWeaknessProfile(weakness: unknown) {
      upsertedWeaknesses.push(weakness);
      return weakness;
    },
    async upsertProgress(progress: unknown) {
      upsertedProgress.push(progress);
      return progress;
    }
  };
  const calibration = createCalibrationResult(
    {
      level: "intermediate",
      dailyMinutes: 25,
      goal: "work",
      microphoneStatus: "granted"
    },
    "2026-07-07"
  );

  const firstPersist = await persistCalibrationResult(repository as never, calibration);
  const secondPersist = await persistCalibrationResult(repository as never, calibration);

  assert.equal(firstPersist.userId, "local-2026-07-07");
  assert.deepEqual(secondPersist.sessionIds, firstPersist.sessionIds);
  assert.equal(createdUsers.size, 1);
  assert.equal(createdSessions.size, 2);
  assert.equal(upsertedWeaknesses.length, 2);
  assert.equal(upsertedProgress.length, 2);
});
