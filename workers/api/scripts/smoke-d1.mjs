import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0001_initial.sql", import.meta.url), "utf8");
const db = new DatabaseSync(":memory:");

db.exec(migration);

const now = "2026-07-07T00:00:00.000Z";

db.prepare(`
  INSERT INTO users (id, native_language, target_accent, current_level, daily_minutes, start_date, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`).run("user_123", "zh-CN", "mixed", "intermediate", 25, "2026-07-07", now);

db.prepare(`
  INSERT INTO training_sessions (
    id, user_id, type, title, duration_seconds, score, completed_at, created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`).run("session_123", "user_123", "listening", "Baseline listening", 0, null, null, now);

db.prepare(`
  INSERT INTO phrase_memory (
    id, user_id, phrase, meaning, example, source, recognition_level,
    hearing_level, usage_level, status, fail_count, success_count,
    next_review_at, updated_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  "phrase_123",
  "user_123",
  "figure out",
  "understand or solve",
  "Let's figure it out.",
  "listening",
  1,
  1,
  0,
  "new",
  0,
  0,
  now,
  now
);

db.prepare(`
  INSERT INTO weakness_profiles (
    id, user_id, category, type, label, evidence_count, severity,
    last_seen_at, next_training_at, status
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  "weakness_123",
  "user_123",
  "listening",
  "chunk_not_recognized",
  "Missed common chunk",
  1,
  3,
  now,
  now,
  "active"
);

db.prepare(`
  INSERT INTO training_session_phrase_targets (session_id, phrase_id, position)
  VALUES (?, ?, ?)
`).run("session_123", "phrase_123", 0);

db.prepare(`
  INSERT INTO training_session_weakness_targets (session_id, weakness_id, position)
  VALUES (?, ?, ?)
`).run("session_123", "weakness_123", 0);

db.prepare(`
  INSERT INTO listening_failures (
    id, user_id, session_id, phrase_id, transcript, user_recall, failure_type,
    explanation, severity, audio_start_ms, audio_end_ms, created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  "failure_123",
  "user_123",
  "session_123",
  "phrase_123",
  "Let's figure it out.",
  "User missed figure out.",
  "chunk_not_recognized",
  "The phrase was parsed word by word.",
  3,
  0,
  1200,
  now
);

db.prepare(`
  INSERT INTO speaking_records (
    id, user_id, session_id, prompt, transcript, audio_r2_key, fluency_score,
    pronunciation_score, naturalness_score, grammar_score, response_latency_ms,
    improved_answer, created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  "speaking_123",
  "user_123",
  "session_123",
  "Tell me about your work.",
  "I solve product problems.",
  "recordings/user_123/speaking_123.webm",
  70,
  72,
  68,
  80,
  1800,
  "I usually work through product problems with the team.",
  now
);

db.prepare(`
  INSERT INTO progress (
    id, user_id, date, training_minutes, listening_score, speaking_score,
    active_phrases, weak_phrases, average_latency_ms, streak_day
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run("progress_123", "user_123", "2026-07-07", 20, 65, 70, 0, 1, 1800, 1);

const session = db.prepare(`
  SELECT training_sessions.id, users.native_language
  FROM training_sessions
  JOIN users ON users.id = training_sessions.user_id
  WHERE training_sessions.id = ?
`).get("session_123");

assert.equal(session.id, "session_123");
assert.equal(session.native_language, "zh-CN");

const targetCounts = db.prepare(`
  SELECT
    (SELECT COUNT(*) FROM training_session_phrase_targets) AS phrase_targets,
    (SELECT COUNT(*) FROM training_session_weakness_targets) AS weakness_targets,
    (SELECT COUNT(*) FROM listening_failures) AS listening_failures,
    (SELECT COUNT(*) FROM speaking_records) AS speaking_records,
    (SELECT COUNT(*) FROM progress) AS progress_rows
`).get();

assert.equal(targetCounts.phrase_targets, 1);
assert.equal(targetCounts.weakness_targets, 1);
assert.equal(targetCounts.listening_failures, 1);
assert.equal(targetCounts.speaking_records, 1);
assert.equal(targetCounts.progress_rows, 1);

const speakingColumns = db.prepare("PRAGMA table_info(speaking_records)").all();
const columnNames = speakingColumns.map((column) => column.name);

assert.ok(columnNames.includes("audio_r2_key"));
assert.ok(!columnNames.includes("audio_blob"));
assert.ok(!columnNames.includes("audio_base64"));

db.close();
console.log("D1 migration smoke check passed");
