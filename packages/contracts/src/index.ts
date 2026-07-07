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
  label: string;
  status: "unknown" | "active";
};

export type DailyPlan = {
  userId: string;
  date: string;
  totalMinutes: number;
  tasks: TrainingTask[];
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

export function createSampleDailyPlan(userId: string, date = "2026-07-07"): DailyPlan {
  const tasks: TrainingTask[] = [
    {
      id: "baseline-listening",
      type: "listening",
      title: "Baseline listening recall",
      durationMinutes: 10,
      targetWeakness: { id: null, label: "Unknown baseline", status: "unknown" }
    },
    {
      id: "baseline-speaking",
      type: "speaking",
      title: "Baseline speaking response",
      durationMinutes: 10,
      targetWeakness: { id: null, label: "Unknown baseline", status: "unknown" }
    }
  ];

  return {
    userId,
    date,
    totalMinutes: tasks.reduce((sum, task) => sum + task.durationMinutes, 0),
    tasks
  };
}
