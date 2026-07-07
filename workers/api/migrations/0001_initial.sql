PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  native_language TEXT NOT NULL DEFAULT 'zh-CN',
  target_accent TEXT NOT NULL DEFAULT 'mixed',
  current_level TEXT NOT NULL DEFAULT 'intermediate',
  daily_minutes INTEGER NOT NULL DEFAULT 25,
  start_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS training_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('listening', 'speaking', 'shadowing', 'review')),
  title TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  score REAL,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS training_session_weakness_targets (
  session_id TEXT NOT NULL,
  weakness_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session_id, weakness_id),
  FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (weakness_id) REFERENCES weakness_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS training_session_phrase_targets (
  session_id TEXT NOT NULL,
  phrase_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session_id, phrase_id),
  FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (phrase_id) REFERENCES phrase_memory(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS phrase_memory (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  phrase TEXT NOT NULL,
  meaning TEXT NOT NULL,
  example TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL CHECK (source IN ('listening', 'speaking', 'manual')),
  recognition_level INTEGER NOT NULL DEFAULT 0,
  hearing_level INTEGER NOT NULL DEFAULT 0,
  usage_level INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('new', 'weak', 'review', 'stable')),
  fail_count INTEGER NOT NULL DEFAULT 0,
  success_count INTEGER NOT NULL DEFAULT 0,
  next_review_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS listening_failures (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  phrase_id TEXT,
  transcript TEXT NOT NULL,
  user_recall TEXT NOT NULL,
  failure_type TEXT NOT NULL,
  explanation TEXT NOT NULL,
  severity INTEGER NOT NULL CHECK (severity BETWEEN 1 AND 5),
  audio_start_ms INTEGER,
  audio_end_ms INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (phrase_id) REFERENCES phrase_memory(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS speaking_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  transcript TEXT NOT NULL,
  audio_r2_key TEXT,
  fluency_score INTEGER NOT NULL CHECK (fluency_score BETWEEN 0 AND 100),
  pronunciation_score INTEGER NOT NULL CHECK (pronunciation_score BETWEEN 0 AND 100),
  naturalness_score INTEGER NOT NULL CHECK (naturalness_score BETWEEN 0 AND 100),
  grammar_score INTEGER NOT NULL CHECK (grammar_score BETWEEN 0 AND 100),
  response_latency_ms INTEGER NOT NULL,
  improved_answer TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES training_sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS weakness_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('listening', 'speaking', 'phrase')),
  type TEXT NOT NULL,
  label TEXT NOT NULL,
  evidence_count INTEGER NOT NULL DEFAULT 0,
  severity INTEGER NOT NULL CHECK (severity BETWEEN 1 AND 5),
  last_seen_at TEXT NOT NULL,
  next_training_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'improving', 'resolved')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  training_minutes INTEGER NOT NULL DEFAULT 0,
  listening_score INTEGER NOT NULL DEFAULT 0,
  speaking_score INTEGER NOT NULL DEFAULT 0,
  active_phrases INTEGER NOT NULL DEFAULT 0,
  weak_phrases INTEGER NOT NULL DEFAULT 0,
  average_latency_ms INTEGER NOT NULL DEFAULT 0,
  streak_day INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_training_sessions_user_created ON training_sessions (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_training_session_weakness_targets_weakness ON training_session_weakness_targets (weakness_id);
CREATE INDEX IF NOT EXISTS idx_training_session_phrase_targets_phrase ON training_session_phrase_targets (phrase_id);
CREATE INDEX IF NOT EXISTS idx_phrase_memory_user_review ON phrase_memory (user_id, next_review_at);
CREATE INDEX IF NOT EXISTS idx_listening_failures_session ON listening_failures (session_id);
CREATE INDEX IF NOT EXISTS idx_speaking_records_session ON speaking_records (session_id);
CREATE INDEX IF NOT EXISTS idx_weakness_profiles_user_status ON weakness_profiles (user_id, status);
