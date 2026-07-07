export type UserRecord = {
  id: string;
  nativeLanguage: string;
  targetAccent: string;
  currentLevel: string;
  dailyMinutes: number;
  startDate: string;
  createdAt: string;
};

export type TrainingSessionRecord = {
  id: string;
  userId: string;
  type: "listening" | "speaking" | "shadowing" | "review";
  title: string;
  targetWeaknessIds: string[];
  targetPhraseIds: string[];
  durationSeconds: number;
  score: number | null;
  completedAt: string | null;
  createdAt: string;
};

export type PhraseMemoryRecord = {
  id: string;
  userId: string;
  phrase: string;
  meaning: string;
  example: string;
  source: "listening" | "speaking" | "manual";
  recognitionLevel: number;
  hearingLevel: number;
  usageLevel: number;
  status: "new" | "weak" | "review" | "stable";
  failCount: number;
  successCount: number;
  nextReviewAt: string;
  updatedAt: string;
};

export type ListeningFailureRecord = {
  id: string;
  userId: string;
  sessionId: string;
  phraseId: string | null;
  transcript: string;
  userRecall: string;
  failureType: string;
  explanation: string;
  severity: number;
  audioStartMs: number | null;
  audioEndMs: number | null;
  createdAt: string;
};

export type SpeakingRecord = {
  id: string;
  userId: string;
  sessionId: string;
  prompt: string;
  transcript: string;
  audioR2Key: string | null;
  fluencyScore: number;
  pronunciationScore: number;
  naturalnessScore: number;
  grammarScore: number;
  responseLatencyMs: number;
  improvedAnswer: string;
  createdAt: string;
};

export type WeaknessProfileRecord = {
  id: string;
  userId: string;
  category: "listening" | "speaking" | "phrase";
  type: string;
  label: string;
  evidenceCount: number;
  severity: number;
  lastSeenAt: string;
  nextTrainingAt: string;
  status: "active" | "improving" | "resolved";
};

export type ProgressRecord = {
  id: string;
  userId: string;
  date: string;
  trainingMinutes: number;
  listeningScore: number;
  speakingScore: number;
  activePhrases: number;
  weakPhrases: number;
  averageLatencyMs: number;
  streakDay: number;
};

type UserRow = {
  id: string;
  native_language: string;
  target_accent: string;
  current_level: string;
  daily_minutes: number;
  start_date: string;
  created_at: string;
};

type TrainingSessionRow = {
  id: string;
  user_id: string;
  type: TrainingSessionRecord["type"];
  title: string;
  duration_seconds: number;
  score: number | null;
  completed_at: string | null;
  created_at: string;
};

type PhraseMemoryRow = {
  id: string;
  user_id: string;
  phrase: string;
  meaning: string;
  example: string;
  source: PhraseMemoryRecord["source"];
  recognition_level: number;
  hearing_level: number;
  usage_level: number;
  status: PhraseMemoryRecord["status"];
  fail_count: number;
  success_count: number;
  next_review_at: string;
  updated_at: string;
};

type ListeningFailureRow = {
  id: string;
  user_id: string;
  session_id: string;
  phrase_id: string | null;
  transcript: string;
  user_recall: string;
  failure_type: string;
  explanation: string;
  severity: number;
  audio_start_ms: number | null;
  audio_end_ms: number | null;
  created_at: string;
};

type SpeakingRecordRow = {
  id: string;
  user_id: string;
  session_id: string;
  prompt: string;
  transcript: string;
  audio_r2_key: string | null;
  fluency_score: number;
  pronunciation_score: number;
  naturalness_score: number;
  grammar_score: number;
  response_latency_ms: number;
  improved_answer: string;
  created_at: string;
};

type WeaknessProfileRow = {
  id: string;
  user_id: string;
  category: WeaknessProfileRecord["category"];
  type: string;
  label: string;
  evidence_count: number;
  severity: number;
  last_seen_at: string;
  next_training_at: string;
  status: WeaknessProfileRecord["status"];
};

type ProgressRow = {
  id: string;
  user_id: string;
  date: string;
  training_minutes: number;
  listening_score: number;
  speaking_score: number;
  active_phrases: number;
  weak_phrases: number;
  average_latency_ms: number;
  streak_day: number;
};

function toUser(row: UserRow): UserRecord {
  return {
    id: row.id,
    nativeLanguage: row.native_language,
    targetAccent: row.target_accent,
    currentLevel: row.current_level,
    dailyMinutes: row.daily_minutes,
    startDate: row.start_date,
    createdAt: row.created_at
  };
}

function toTrainingSession(row: TrainingSessionRow): TrainingSessionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    targetWeaknessIds: [],
    targetPhraseIds: [],
    durationSeconds: row.duration_seconds,
    score: row.score,
    completedAt: row.completed_at,
    createdAt: row.created_at
  };
}

function toPhraseMemory(row: PhraseMemoryRow): PhraseMemoryRecord {
  return {
    id: row.id,
    userId: row.user_id,
    phrase: row.phrase,
    meaning: row.meaning,
    example: row.example,
    source: row.source,
    recognitionLevel: row.recognition_level,
    hearingLevel: row.hearing_level,
    usageLevel: row.usage_level,
    status: row.status,
    failCount: row.fail_count,
    successCount: row.success_count,
    nextReviewAt: row.next_review_at,
    updatedAt: row.updated_at
  };
}

function toListeningFailure(row: ListeningFailureRow): ListeningFailureRecord {
  return {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    phraseId: row.phrase_id,
    transcript: row.transcript,
    userRecall: row.user_recall,
    failureType: row.failure_type,
    explanation: row.explanation,
    severity: row.severity,
    audioStartMs: row.audio_start_ms,
    audioEndMs: row.audio_end_ms,
    createdAt: row.created_at
  };
}

function toSpeakingRecord(row: SpeakingRecordRow): SpeakingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    prompt: row.prompt,
    transcript: row.transcript,
    audioR2Key: row.audio_r2_key,
    fluencyScore: row.fluency_score,
    pronunciationScore: row.pronunciation_score,
    naturalnessScore: row.naturalness_score,
    grammarScore: row.grammar_score,
    responseLatencyMs: row.response_latency_ms,
    improvedAnswer: row.improved_answer,
    createdAt: row.created_at
  };
}

function toWeaknessProfile(row: WeaknessProfileRow): WeaknessProfileRecord {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    type: row.type,
    label: row.label,
    evidenceCount: row.evidence_count,
    severity: row.severity,
    lastSeenAt: row.last_seen_at,
    nextTrainingAt: row.next_training_at,
    status: row.status
  };
}

function toProgress(row: ProgressRow): ProgressRecord {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    trainingMinutes: row.training_minutes,
    listeningScore: row.listening_score,
    speakingScore: row.speaking_score,
    activePhrases: row.active_phrases,
    weakPhrases: row.weak_phrases,
    averageLatencyMs: row.average_latency_ms,
    streakDay: row.streak_day
  };
}

export function createRepository(db: D1Database) {
  return {
    async createUser(user: UserRecord) {
      await db
        .prepare(`
          INSERT INTO users (
            id, native_language, target_accent, current_level,
            daily_minutes, start_date, created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          user.id,
          user.nativeLanguage,
          user.targetAccent,
          user.currentLevel,
          user.dailyMinutes,
          user.startDate,
          user.createdAt
        )
        .run();

      return user;
    },

    async getUser(id: string) {
      const row = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
      return row ? toUser(row) : null;
    },

    async createTrainingSession(session: TrainingSessionRecord) {
      await db
        .prepare(`
          INSERT INTO training_sessions (
            id, user_id, type, title, duration_seconds, score, completed_at, created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          session.id,
          session.userId,
          session.type,
          session.title,
          session.durationSeconds,
          session.score,
          session.completedAt,
          session.createdAt
        )
        .run();

      for (const [position, weaknessId] of session.targetWeaknessIds.entries()) {
        await db
          .prepare(`
            INSERT INTO training_session_weakness_targets (session_id, weakness_id, position)
            VALUES (?, ?, ?)
          `)
          .bind(session.id, weaknessId, position)
          .run();
      }

      for (const [position, phraseId] of session.targetPhraseIds.entries()) {
        await db
          .prepare(`
            INSERT INTO training_session_phrase_targets (session_id, phrase_id, position)
            VALUES (?, ?, ?)
          `)
          .bind(session.id, phraseId, position)
          .run();
      }

      return session;
    },

    async getTrainingSession(id: string) {
      const row = await db.prepare("SELECT * FROM training_sessions WHERE id = ?").bind(id).first<TrainingSessionRow>();
      if (!row) {
        return null;
      }

      const session = toTrainingSession(row);
      const weaknessTargets = await db
        .prepare("SELECT weakness_id FROM training_session_weakness_targets WHERE session_id = ? ORDER BY position")
        .bind(id)
        .all<{ weakness_id: string }>();
      const phraseTargets = await db
        .prepare("SELECT phrase_id FROM training_session_phrase_targets WHERE session_id = ? ORDER BY position")
        .bind(id)
        .all<{ phrase_id: string }>();

      session.targetWeaknessIds = weaknessTargets.results.map((target) => target.weakness_id);
      session.targetPhraseIds = phraseTargets.results.map((target) => target.phrase_id);

      return session;
    },

    async upsertPhraseMemory(phrase: PhraseMemoryRecord) {
      await db
        .prepare(`
          INSERT INTO phrase_memory (
            id, user_id, phrase, meaning, example, source, recognition_level,
            hearing_level, usage_level, status, fail_count, success_count,
            next_review_at, updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            phrase = excluded.phrase,
            meaning = excluded.meaning,
            example = excluded.example,
            source = excluded.source,
            recognition_level = excluded.recognition_level,
            hearing_level = excluded.hearing_level,
            usage_level = excluded.usage_level,
            status = excluded.status,
            fail_count = excluded.fail_count,
            success_count = excluded.success_count,
            next_review_at = excluded.next_review_at,
            updated_at = excluded.updated_at
        `)
        .bind(
          phrase.id,
          phrase.userId,
          phrase.phrase,
          phrase.meaning,
          phrase.example,
          phrase.source,
          phrase.recognitionLevel,
          phrase.hearingLevel,
          phrase.usageLevel,
          phrase.status,
          phrase.failCount,
          phrase.successCount,
          phrase.nextReviewAt,
          phrase.updatedAt
        )
        .run();

      return phrase;
    },

    async getPhraseMemory(id: string) {
      const row = await db.prepare("SELECT * FROM phrase_memory WHERE id = ?").bind(id).first<PhraseMemoryRow>();
      return row ? toPhraseMemory(row) : null;
    },

    async listPhraseMemory(userId: string, limit = 50) {
      const rows = await db
        .prepare(`
          SELECT *
          FROM phrase_memory
          WHERE user_id = ?
          ORDER BY next_review_at ASC, updated_at DESC
          LIMIT ?
        `)
        .bind(userId, limit)
        .all<PhraseMemoryRow>();

      return rows.results.map(toPhraseMemory);
    },

    async listDuePhraseMemory(userId: string, date: string, limit = 3) {
      const rows = await db
        .prepare(`
          SELECT *
          FROM phrase_memory
          WHERE user_id = ?
            AND next_review_at <= ?
            AND status IN ('new', 'weak', 'review')
          ORDER BY next_review_at ASC
          LIMIT ?
        `)
        .bind(userId, `${date}T23:59:59.999Z`, limit)
        .all<PhraseMemoryRow>();

      return rows.results.map(toPhraseMemory);
    },

    async createListeningFailure(failure: ListeningFailureRecord) {
      await db
        .prepare(`
          INSERT INTO listening_failures (
            id, user_id, session_id, phrase_id, transcript, user_recall,
            failure_type, explanation, severity, audio_start_ms, audio_end_ms,
            created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          failure.id,
          failure.userId,
          failure.sessionId,
          failure.phraseId,
          failure.transcript,
          failure.userRecall,
          failure.failureType,
          failure.explanation,
          failure.severity,
          failure.audioStartMs,
          failure.audioEndMs,
          failure.createdAt
        )
        .run();

      return failure;
    },

    async getListeningFailure(id: string) {
      const row = await db.prepare("SELECT * FROM listening_failures WHERE id = ?").bind(id).first<ListeningFailureRow>();
      return row ? toListeningFailure(row) : null;
    },

    async createSpeakingRecord(record: SpeakingRecord) {
      await db
        .prepare(`
          INSERT INTO speaking_records (
            id, user_id, session_id, prompt, transcript, audio_r2_key,
            fluency_score, pronunciation_score, naturalness_score, grammar_score,
            response_latency_ms, improved_answer, created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          record.id,
          record.userId,
          record.sessionId,
          record.prompt,
          record.transcript,
          record.audioR2Key,
          record.fluencyScore,
          record.pronunciationScore,
          record.naturalnessScore,
          record.grammarScore,
          record.responseLatencyMs,
          record.improvedAnswer,
          record.createdAt
        )
        .run();

      return record;
    },

    async getSpeakingRecord(id: string) {
      const row = await db.prepare("SELECT * FROM speaking_records WHERE id = ?").bind(id).first<SpeakingRecordRow>();
      return row ? toSpeakingRecord(row) : null;
    },

    async upsertWeaknessProfile(weakness: WeaknessProfileRecord) {
      await db
        .prepare(`
          INSERT INTO weakness_profiles (
            id, user_id, category, type, label, evidence_count, severity,
            last_seen_at, next_training_at, status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            category = excluded.category,
            type = excluded.type,
            label = excluded.label,
            evidence_count = excluded.evidence_count,
            severity = excluded.severity,
            last_seen_at = excluded.last_seen_at,
            next_training_at = excluded.next_training_at,
            status = excluded.status
        `)
        .bind(
          weakness.id,
          weakness.userId,
          weakness.category,
          weakness.type,
          weakness.label,
          weakness.evidenceCount,
          weakness.severity,
          weakness.lastSeenAt,
          weakness.nextTrainingAt,
          weakness.status
        )
        .run();

      return weakness;
    },

    async getWeaknessProfile(id: string) {
      const row = await db.prepare("SELECT * FROM weakness_profiles WHERE id = ?").bind(id).first<WeaknessProfileRow>();
      return row ? toWeaknessProfile(row) : null;
    },

    async listActiveWeaknessProfiles(userId: string, limit = 3) {
      const rows = await db
        .prepare(`
          SELECT *
          FROM weakness_profiles
          WHERE user_id = ?
            AND status = 'active'
          ORDER BY
            (severity * 10)
              + (evidence_count * 2)
              + CASE
                  WHEN type IN ('speaking_latency', 'chunk_not_recognized') THEN 5
                  ELSE 0
                END DESC,
            last_seen_at DESC
          LIMIT ?
        `)
        .bind(userId, limit)
        .all<WeaknessProfileRow>();

      return rows.results.map(toWeaknessProfile);
    },

    async upsertProgress(progress: ProgressRecord) {
      await db
        .prepare(`
          INSERT INTO progress (
            id, user_id, date, training_minutes, listening_score, speaking_score,
            active_phrases, weak_phrases, average_latency_ms, streak_day
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, date) DO UPDATE SET
            training_minutes = excluded.training_minutes,
            listening_score = excluded.listening_score,
            speaking_score = excluded.speaking_score,
            active_phrases = excluded.active_phrases,
            weak_phrases = excluded.weak_phrases,
            average_latency_ms = excluded.average_latency_ms,
            streak_day = excluded.streak_day
        `)
        .bind(
          progress.id,
          progress.userId,
          progress.date,
          progress.trainingMinutes,
          progress.listeningScore,
          progress.speakingScore,
          progress.activePhrases,
          progress.weakPhrases,
          progress.averageLatencyMs,
          progress.streakDay
        )
        .run();

      return progress;
    },

    async getProgress(userId: string, date: string) {
      const row = await db
        .prepare("SELECT * FROM progress WHERE user_id = ? AND date = ?")
        .bind(userId, date)
        .first<ProgressRow>();
      return row ? toProgress(row) : null;
    },

    async listProgressDays(userId: string, startDate: string, endDate: string) {
      const rows = await db
        .prepare(`
          SELECT *
          FROM progress
          WHERE user_id = ?
            AND date >= ?
            AND date <= ?
          ORDER BY date ASC
        `)
        .bind(userId, startDate, endDate)
        .all<ProgressRow>();

      return rows.results.map(toProgress);
    }
  };
}
