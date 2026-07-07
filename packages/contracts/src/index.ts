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

export type ProgressDay = {
  date: string;
  trainingMinutes: number;
  listeningScore: number;
  speakingScore: number;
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
