export type TrainingTaskType = "listening" | "speaking" | "phrase-review";

export type TrainingTask = {
  id: string;
  type: TrainingTaskType;
  title: string;
  durationMinutes: number;
  targetWeakness: WeaknessTarget;
};

export type WeaknessKind =
  | "baseline_unknown"
  | "microphone_permission"
  | "phrase_due"
  | "chunk_not_recognized"
  | "speaking_latency";

export type WeaknessTarget = {
  id: string | null;
  kind: WeaknessKind;
  label: string;
  status: "unknown" | "active";
};

export type PlannedTrainingTask = TrainingTask & {
  source: "baseline" | "phrase" | "weakness";
  status: "pending" | "complete";
};

export type DailyPlan = {
  userId: string;
  date: string;
  totalMinutes: number;
  tasks: TrainingTask[];
};

export type PhrasePlanSignal = {
  id: string;
  phrase: string;
  due: boolean;
  status: "new" | "weak" | "review" | "stable";
};

export type PhraseBrainItem = {
  id: string;
  userId: string;
  phrase: string;
  meaning: string;
  example: string;
  source: "listening" | "speaking" | "manual";
  recognitionLevel: number;
  hearingLevel: number;
  usageLevel: number;
  status: PhrasePlanSignal["status"];
  nextReviewAt: string;
};

export type PhraseReviewOutcome = "success" | "fail";

export type ProgressDay = {
  date: string;
  trainingMinutes: number;
  listeningScore: number;
  speakingScore: number;
};

export type SessionResultSummary = {
  userId: string;
  date: string;
  totalMinutes: number;
  strongestSignal: string;
  mainWeakness: string;
  savedPhraseCount: number;
  tomorrowHint: string;
};

export type ListeningExercise = {
  id: string;
  userId: string;
  title: string;
  transcript: string;
  targetPhrase: string;
  meaning: string;
  context: "work" | "life";
};

export type ListeningChunkDiagnosis = {
  phrase: string;
  evidence: string;
  reason: string;
  nextAction: string;
  severity: number;
};

export type ListeningDiagnosis = {
  exerciseId: string;
  userId: string;
  transcript: string;
  userRecall: string;
  missedChunks: ListeningChunkDiagnosis[];
};

export type ListeningCompletionInput = ListeningDiagnosis & {
  sessionId: string;
};

export type SpeakingPrompt = {
  id: string;
  userId: string;
  title: string;
  question: string;
  context: "work" | "life";
};

export type SpeakingPhraseCandidate = {
  phrase: string;
  meaning: string;
  example: string;
};

export type SpeakingEvaluation = {
  promptId: string;
  userId: string;
  prompt: string;
  transcript: string;
  responseLatencyMs: number;
  scores: AiFeedback["scores"];
  weaknesses: WeaknessTarget[];
  suggestedAnswer: string;
  phraseCandidates: SpeakingPhraseCandidate[];
};

export type SpeakingCompletionInput = SpeakingEvaluation & {
  sessionId: string;
  audioBase64?: string;
};

export type DashboardState = {
  userId: string;
  date: string;
  currentLevel: CalibrationInput["level"];
  dailyMinutes: number;
  streakDay: number;
  plan: DailyPlan & { tasks: PlannedTrainingTask[] };
  topWeaknesses: WeaknessTarget[];
  sevenDayBaseline: ProgressDay[];
};

export type PlannerInput = {
  calibration: CalibrationResult;
  date?: string;
  completedTaskIds?: string[];
  duePhrases?: PhrasePlanSignal[];
  activeWeaknesses?: WeaknessTarget[];
  progressDays?: ProgressDay[];
  streakDay?: number;
};

export type CalibrationInput = {
  level: "simple" | "intermediate" | "advanced";
  dailyMinutes: number;
  goal: "work" | "life" | "video" | "mixed";
  microphoneStatus: "granted" | "denied";
};

export type CalibrationResult = {
  userId: string;
  user: {
    id: string;
    nativeLanguage: "zh-CN";
    targetAccent: "mixed";
    currentLevel: CalibrationInput["level"];
    dailyMinutes: number;
    startDate: string;
  };
  baseline: {
    listeningPrompt: string;
    speakingPrompt: string;
    initialWeakness: WeaknessTarget;
    averageLatencyMs: number;
  };
  plan: DailyPlan;
};

export type AgentErrorResponse = {
  ok: false;
  error: string;
  code?: string;
};

export type AgentSuccessResponse<T> = {
  ok: true;
  data: T;
};

export type AgentResponse<T> = AgentSuccessResponse<T> | AgentErrorResponse;

export const CONTRACT_VERSION = "2026-07-07";

export type AiModality = "listening" | "speaking";

export type AiFeedback = {
  sessionId: string;
  userId: string;
  modality: AiModality;
  transcript: string;
  scores: {
    fluency: number;
    pronunciation: number;
    naturalness: number;
    grammar: number;
  };
  weaknesses: WeaknessTarget[];
  suggestedAnswer: string;
};

export type TtsInput = {
  text: string;
  voice?: string;
  format?: "mp3" | "wav";
};

export type TtsResult = {
  provider: "xiaomi-mimo" | "mock";
  contentType: string;
  audioUrl?: string;
  audioBase64?: string;
};

export type SttInput = {
  audioUrl?: string;
  audioBase64?: string;
  language?: "en" | "zh" | "auto";
};

export type SttResult = {
  provider: "whisper-compatible" | "mock";
  transcript: string;
  confidence: number;
};

export function validateAiFeedback(value: unknown): AgentResponse<AiFeedback> {
  if (!isRecord(value)) {
    return validationError("AI feedback must be an object");
  }

  if (!isString(value.sessionId) || !isString(value.userId)) {
    return validationError("AI feedback requires sessionId and userId");
  }

  if (value.modality !== "listening" && value.modality !== "speaking") {
    return validationError("AI feedback modality must be listening or speaking");
  }

  if (!isString(value.transcript) || !isString(value.suggestedAnswer)) {
    return validationError("AI feedback requires transcript and suggestedAnswer");
  }

  if (!isRecord(value.scores)) {
    return validationError("AI feedback requires scores");
  }

  const scores = {
    fluency: value.scores.fluency,
    pronunciation: value.scores.pronunciation,
    naturalness: value.scores.naturalness,
    grammar: value.scores.grammar
  };

  if (!Object.values(scores).every(isScore)) {
    return validationError("AI feedback scores must be between 0 and 100");
  }

  if (!Array.isArray(value.weaknesses) || !value.weaknesses.every(isWeaknessTarget)) {
    return validationError("AI feedback weaknesses are invalid");
  }

  return {
    ok: true,
    data: {
      sessionId: value.sessionId,
      userId: value.userId,
      modality: value.modality,
      transcript: value.transcript,
      scores,
      weaknesses: value.weaknesses,
      suggestedAnswer: value.suggestedAnswer
    }
  };
}

export function validateTtsInput(value: unknown): AgentResponse<TtsInput> {
  if (!isRecord(value) || !isString(value.text) || value.text.trim().length === 0) {
    return validationError("TTS text is required");
  }

  if (value.text.length > 2000) {
    return validationError("TTS text is too long");
  }

  if (value.format !== undefined && value.format !== "mp3" && value.format !== "wav") {
    return validationError("TTS format must be mp3 or wav");
  }

  return {
    ok: true,
    data: {
      text: value.text,
      voice: isString(value.voice) ? value.voice : undefined,
      format: value.format === "wav" ? "wav" : "mp3"
    }
  };
}

export function validateSttInput(value: unknown): AgentResponse<SttInput> {
  if (!isRecord(value)) {
    return validationError("STT input must be an object");
  }

  if (!isString(value.audioUrl) && !isString(value.audioBase64)) {
    return validationError("STT requires audioUrl or audioBase64");
  }

  if (value.language !== undefined && value.language !== "en" && value.language !== "zh" && value.language !== "auto") {
    return validationError("STT language must be en, zh, or auto");
  }

  return {
    ok: true,
    data: {
      audioUrl: isString(value.audioUrl) ? value.audioUrl : undefined,
      audioBase64: isString(value.audioBase64) ? value.audioBase64 : undefined,
      language: value.language === "en" || value.language === "zh" || value.language === "auto" ? value.language : "auto"
    }
  };
}

export function createCalibrationResult(input: CalibrationInput, date = "2026-07-07"): CalibrationResult {
  const userId = `local-${date}`;
  const initialWeakness: WeaknessTarget = {
    id: null,
    kind: input.microphoneStatus === "denied" ? "microphone_permission" : "baseline_unknown",
    label: input.microphoneStatus === "denied" ? "Microphone permission" : "Unknown baseline",
    status: "unknown"
  };

  return {
    userId,
    user: {
      id: userId,
      nativeLanguage: "zh-CN",
      targetAccent: "mixed",
      currentLevel: input.level,
      dailyMinutes: input.dailyMinutes,
      startDate: date
    },
    baseline: {
      listeningPrompt: "Listen once without subtitles and write the main idea.",
      speakingPrompt: "Answer one practical question about your work or daily life.",
      initialWeakness,
      averageLatencyMs: input.microphoneStatus === "denied" ? 0 : 1800
    },
    plan: createSampleDailyPlan(userId, date)
  };
}

export function createListeningExercise(userId: string, date = "2026-07-07"): ListeningExercise {
  return {
    id: `listening-${date}`,
    userId,
    title: "Quick work update",
    transcript: "I was trying to figure out why the plan changed, but it turns out the client just moved the deadline.",
    targetPhrase: "figure out",
    meaning: "understand or solve something",
    context: "work"
  };
}

export function diagnoseListeningRecall(exercise: ListeningExercise, userRecall: string): ListeningDiagnosis {
  const normalizedRecall = userRecall.toLowerCase();
  const missedTargetPhrase = !normalizedRecall.includes(exercise.targetPhrase.toLowerCase());

  return {
    exerciseId: exercise.id,
    userId: exercise.userId,
    transcript: exercise.transcript,
    userRecall,
    missedChunks: missedTargetPhrase
      ? [
          {
            phrase: exercise.targetPhrase,
            evidence: exercise.transcript,
            reason: `"${exercise.targetPhrase}" is a chunk. Trying to translate each word slows down real listening.`,
            nextAction: `Review and reuse "${exercise.targetPhrase}" in one spoken answer today.`,
            severity: 3
          }
        ]
      : []
  };
}

export function createSpeakingPrompt(userId: string, date = "2026-07-07"): SpeakingPrompt {
  return {
    id: `speaking-${date}`,
    userId,
    title: "Work decision",
    question: "Tell me about a time you had to explain a decision clearly at work.",
    context: "work"
  };
}

export function evaluateSpeakingAnswer(prompt: SpeakingPrompt, transcript: string, responseLatencyMs: number): SpeakingEvaluation {
  const cleanedTranscript = transcript.trim();
  const wordCount = cleanedTranscript.split(/\s+/).filter(Boolean).length;
  const latencyPenalty = responseLatencyMs > 3000 ? 12 : responseLatencyMs > 1800 ? 6 : 0;
  const fluency = clampScore(68 + Math.min(wordCount, 24) - latencyPenalty);
  const naturalness = cleanedTranscript.toLowerCase().includes("i usually") || cleanedTranscript.toLowerCase().includes("what i usually")
    ? 82
    : 68;
  const grammar = wordCount >= 6 ? 78 : 62;
  const pronunciation = 72;
  const phraseCandidates: SpeakingPhraseCandidate[] = [
    {
      phrase: "what I usually do is",
      meaning: "a natural way to start explaining your normal approach",
      example: "What I usually do is clarify the goal first, then explain the trade-off."
    }
  ];
  const weaknesses: WeaknessTarget[] = responseLatencyMs > 2500
    ? [
        {
          id: null,
          kind: "speaking_latency",
          label: "Slow first response",
          status: "active"
        }
      ]
    : [];

  return {
    promptId: prompt.id,
    userId: prompt.userId,
    prompt: prompt.question,
    transcript: cleanedTranscript,
    responseLatencyMs,
    scores: {
      fluency,
      pronunciation,
      naturalness,
      grammar
    },
    weaknesses,
    suggestedAnswer: "What I usually do is clarify the goal first, explain the trade-off, and then check whether the other person agrees.",
    phraseCandidates
  };
}

export function createSampleDailyPlan(userId: string, date = "2026-07-07"): DailyPlan {
  const tasks: TrainingTask[] = [
    {
      id: "baseline-listening",
      type: "listening",
      title: "Baseline listening recall",
      durationMinutes: 10,
      targetWeakness: { id: null, kind: "baseline_unknown", label: "Unknown baseline", status: "unknown" }
    },
    {
      id: "baseline-speaking",
      type: "speaking",
      title: "Baseline speaking response",
      durationMinutes: 10,
      targetWeakness: { id: null, kind: "baseline_unknown", label: "Unknown baseline", status: "unknown" }
    }
  ];

  return {
    userId,
    date,
    totalMinutes: tasks.reduce((sum, task) => sum + task.durationMinutes, 0),
    tasks
  };
}

export function createRuleBasedDashboard(input: PlannerInput): DashboardState {
  const date = input.date ?? input.calibration.user.startDate;
  const completedTaskIds = new Set(input.completedTaskIds ?? []);
  const duePhrases = (input.duePhrases ?? []).filter((phrase) => phrase.due);
  const topWeaknesses =
    input.activeWeaknesses && input.activeWeaknesses.length > 0
      ? input.activeWeaknesses.slice(0, 3)
      : [input.calibration.baseline.initialWeakness];
  const tasks: PlannedTrainingTask[] = [];

  for (const phrase of duePhrases.slice(0, 1)) {
    tasks.push(toPlannedTask(
      {
        id: `phrase-${phrase.id}`,
        type: "phrase-review",
        title: `Activate "${phrase.phrase}"`,
        durationMinutes: 5,
        targetWeakness: {
          id: phrase.id,
          kind: "phrase_due",
          label: phrase.status === "weak" ? "Weak phrase due" : "Phrase due",
          status: "active"
        }
      },
      "phrase",
      completedTaskIds
    ));
  }

  for (const weakness of topWeaknesses.slice(0, 1)) {
    tasks.push(toPlannedTask(
      {
        id: `weakness-${weakness.kind}`,
        type: weakness.kind === "speaking_latency" || weakness.kind === "microphone_permission" ? "speaking" : "listening",
        title: weakness.kind === "baseline_unknown" ? "Find today's weak spot" : `Train ${weakness.label}`,
        durationMinutes: 10,
        targetWeakness: weakness
      },
      "weakness",
      completedTaskIds
    ));
  }

  for (const task of input.calibration.plan.tasks) {
    if (sumTaskMinutes(tasks) >= input.calibration.user.dailyMinutes) {
      break;
    }

    if (tasks.some((plannedTask) => plannedTask.id === task.id)) {
      continue;
    }

    tasks.push(toPlannedTask(task, "baseline", completedTaskIds));
  }

  return {
    userId: input.calibration.user.id,
    date,
    currentLevel: input.calibration.user.currentLevel,
    dailyMinutes: input.calibration.user.dailyMinutes,
    streakDay: input.streakDay ?? 1,
    plan: {
      userId: input.calibration.user.id,
      date,
      totalMinutes: sumTaskMinutes(tasks),
      tasks
    },
    topWeaknesses,
    sevenDayBaseline: input.progressDays ?? createEmptySevenDayBaseline(date)
  };
}

function toPlannedTask(
  task: TrainingTask,
  source: PlannedTrainingTask["source"],
  completedTaskIds: Set<string>
): PlannedTrainingTask {
  return {
    ...task,
    source,
    status: completedTaskIds.has(task.id) ? "complete" : "pending"
  };
}

function sumTaskMinutes(tasks: Pick<TrainingTask, "durationMinutes">[]) {
  return tasks.reduce((sum, task) => sum + task.durationMinutes, 0);
}

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function createSevenDayDateKeys(date: string): string[] {
  const endDate = new Date(`${date}T00:00:00.000Z`);

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(endDate);
    day.setUTCDate(endDate.getUTCDate() - (6 - index));
    return day.toISOString().slice(0, 10);
  });
}

function createEmptySevenDayBaseline(date: string): ProgressDay[] {
  return createSevenDayDateKeys(date).map((day) => ({
    date: day,
    trainingMinutes: 0,
    listeningScore: 0,
    speakingScore: 0
  }));
}

function validationError(error: string): AgentErrorResponse {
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

function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function isWeaknessKind(value: unknown): value is WeaknessKind {
  return (
    value === "baseline_unknown" ||
    value === "microphone_permission" ||
    value === "phrase_due" ||
    value === "chunk_not_recognized" ||
    value === "speaking_latency"
  );
}

function isWeaknessTarget(value: unknown): value is WeaknessTarget {
  return (
    isRecord(value) &&
    (isString(value.id) || value.id === null) &&
    isWeaknessKind(value.kind) &&
    isString(value.label) &&
    (value.status === "unknown" || value.status === "active")
  );
}
