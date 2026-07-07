export type TrainingTaskType = "listening" | "speaking" | "phrase-review";

export type TrainingTask = {
  id: string;
  type: TrainingTaskType;
  title: string;
  durationMinutes: number;
  targetWeakness: WeaknessTarget;
};

export type WeaknessTarget = {
  id: string | null;
  kind: "baseline_unknown" | "microphone_permission";
  label: string;
  status: "unknown" | "active";
};

export type DailyPlan = {
  userId: string;
  date: string;
  totalMinutes: number;
  tasks: TrainingTask[];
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
};

export type AgentSuccessResponse<T> = {
  ok: true;
  data: T;
};

export type AgentResponse<T> = AgentSuccessResponse<T> | AgentErrorResponse;

export const CONTRACT_VERSION = "2026-07-07";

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
