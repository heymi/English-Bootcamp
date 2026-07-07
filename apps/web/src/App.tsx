import {
  CONTRACT_VERSION,
  createCalibrationResult,
  createListeningExercise,
  createRuleBasedDashboard,
  diagnoseListeningRecall,
  type CalibrationInput,
  type CalibrationResult,
  type DashboardState,
  type ListeningDiagnosis,
  type ListeningExercise,
  type PhrasePlanSignal,
  type PlannedTrainingTask
} from "@english-bootcamp/contracts";
import { useEffect, useState } from "react";
import "./styles.css";

const storageKey = "english-bootcamp.calibration";
const completedTaskIdsKey = "english-bootcamp.completed-task-ids";
const phraseSignalsKey = "english-bootcamp.phrase-signals";

type PermissionState = "idle" | "requesting" | "granted" | "denied" | "unsupported";
type SyncState = "idle" | "syncing" | "synced" | "local-only";
type ListeningLabState = "ready" | "listen" | "recall" | "diagnosis" | "replay";
type ListeningSaveState = "idle" | "saving" | "saved" | "local-only" | "failed";
type SaveOutcome = "remote-saved" | "local-only" | "failed";

export function App() {
  const [level, setLevel] = useState<CalibrationInput["level"]>("intermediate");
  const [dailyMinutes, setDailyMinutes] = useState(25);
  const [goal, setGoal] = useState<CalibrationInput["goal"]>("work");
  const [permission, setPermission] = useState<PermissionState>("idle");
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const [remoteDashboard, setRemoteDashboard] = useState<DashboardState | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);
  const [phraseSignals, setPhraseSignals] = useState<PhrasePlanSignal[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [listeningExercise, setListeningExercise] = useState<ListeningExercise | null>(null);
  const [listeningLabState, setListeningLabState] = useState<ListeningLabState>("ready");
  const [listeningRecall, setListeningRecall] = useState("");
  const [listeningDiagnosis, setListeningDiagnosis] = useState<ListeningDiagnosis | null>(null);
  const [listeningSaveState, setListeningSaveState] = useState<ListeningSaveState>("idle");

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      setResult(JSON.parse(saved) as CalibrationResult);
    }

    const savedCompletedTaskIds = window.localStorage.getItem(completedTaskIdsKey);
    if (savedCompletedTaskIds) {
      setCompletedTaskIds(JSON.parse(savedCompletedTaskIds) as string[]);
    }

    const savedPhraseSignals = window.localStorage.getItem(phraseSignalsKey);
    if (savedPhraseSignals) {
      setPhraseSignals(JSON.parse(savedPhraseSignals) as PhrasePlanSignal[]);
    }
  }, []);

  const localDashboard = result ? createRuleBasedDashboard({ calibration: result, completedTaskIds, duePhrases: phraseSignals }) : null;
  const dashboard = remoteDashboard ? mergeCompletedTaskIds(remoteDashboard, completedTaskIds) : localDashboard;
  const firstPendingTask = dashboard?.plan.tasks.find((task) => task.status === "pending") ?? null;
  const activeTask = dashboard?.plan.tasks.find((task) => task.id === activeTaskId) ?? null;

  useEffect(() => {
    if (!result) {
      return;
    }

    void loadRemoteDashboard(result.user.id).then(setRemoteDashboard);
  }, [result]);

  useEffect(() => {
    if (!result || activeTask?.type !== "listening") {
      return;
    }

    let cancelled = false;
    const fallbackExercise = createListeningExercise(result.user.id);

    setListeningExercise(fallbackExercise);
    setListeningLabState("ready");
    setListeningRecall("");
    setListeningDiagnosis(null);
    setListeningSaveState("idle");

    void loadListeningExercise(result.user.id).then((remoteExercise) => {
      if (!cancelled && remoteExercise) {
        setListeningExercise(remoteExercise);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeTask?.id, activeTask?.type, result]);

  async function requestMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermission("unsupported");
      return;
    }

    setPermission("requesting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setPermission("granted");
    } catch {
      setPermission("denied");
    }
  }

  async function completeCalibration() {
    const input: CalibrationInput = {
      level,
      dailyMinutes,
      goal,
      microphoneStatus: permission === "granted" ? "granted" : "denied"
    };
    const calibration = createCalibrationResult(input);

    window.localStorage.setItem(storageKey, JSON.stringify(calibration));
    window.localStorage.removeItem(completedTaskIdsKey);
    window.localStorage.removeItem(phraseSignalsKey);
    setResult(calibration);
    setRemoteDashboard(null);
    setCompletedTaskIds([]);
    setPhraseSignals([]);
    setActiveTaskId(null);
    setSyncState("syncing");

    const synced = await syncCalibration(input);
    setSyncState(synced ? "synced" : "local-only");
  }

  function completeTask(task: PlannedTrainingTask) {
    const nextCompletedTaskIds = Array.from(new Set([...completedTaskIds, task.id]));

    window.localStorage.setItem(completedTaskIdsKey, JSON.stringify(nextCompletedTaskIds));
    setCompletedTaskIds(nextCompletedTaskIds);
    setActiveTaskId(null);
  }

  async function playListeningAudio(exercise: ListeningExercise, state: ListeningLabState = "listen") {
    setListeningLabState(state);
    const playedProviderAudio = await playProviderAudio(exercise.transcript);

    if (!playedProviderAudio) {
      speakFallback(exercise.transcript);
    }

    setListeningLabState("recall");
  }

  async function diagnoseAndSaveListening(task: PlannedTrainingTask, exercise: ListeningExercise) {
    const diagnosis = diagnoseListeningRecall(exercise, listeningRecall);

    setListeningDiagnosis(diagnosis);
    setListeningLabState("diagnosis");
    setListeningSaveState("saving");

    const savedSignals = diagnosis.missedChunks.map((chunk) => ({
      id: `${exercise.userId}-phrase-${chunk.phrase.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`,
      phrase: chunk.phrase,
      due: true,
      status: "weak" as const
    }));
    const nextPhraseSignals = mergePhraseSignals(phraseSignals, savedSignals);

    const saveOutcome = await saveListeningCompletion({
      ...diagnosis,
      sessionId: task.id
    });

    if (saveOutcome === "failed") {
      setListeningSaveState("failed");
      return;
    }

    window.localStorage.setItem(phraseSignalsKey, JSON.stringify(nextPhraseSignals));
    setPhraseSignals(nextPhraseSignals);

    if (saveOutcome === "remote-saved" && result) {
      const nextRemoteDashboard = await loadRemoteDashboard(result.user.id);
      setRemoteDashboard(nextRemoteDashboard);
    } else {
      setRemoteDashboard(null);
    }

    setListeningSaveState(saveOutcome === "local-only" ? "local-only" : "saved");
  }

  if (result && dashboard) {
    return (
      <main className="shell">
        <p className="eyebrow">Contract {CONTRACT_VERSION}</p>
        <h1>Today</h1>
        <p className="lede">A compact plan built from your baseline, due phrases, and active weak spots.</p>
        <section className="summary" aria-label="Today dashboard">
          <div>
            <span>Level</span>
            <strong>{dashboard.currentLevel}</strong>
          </div>
          <div>
            <span>Daily target</span>
            <strong>{dashboard.dailyMinutes} min</strong>
          </div>
          <div>
            <span>Streak</span>
            <strong>{dashboard.streakDay} day</strong>
          </div>
          <div>
            <span>Storage</span>
            <strong>{storageCopy(syncState)}</strong>
          </div>
        </section>

        <section className="focus-grid" aria-label="Weakness and progress">
          <div>
            <span>Top weakness</span>
            <strong>{dashboard.topWeaknesses[0]?.label ?? "No active weakness yet"}</strong>
          </div>
          <div>
            <span>7-day baseline</span>
            <strong>{baselineCopy(dashboard)}</strong>
          </div>
        </section>

        <section aria-label="Today plan">
          {dashboard.plan.tasks.map((task) => (
            <div className="task-row" key={task.id}>
              <div>
                <strong>{task.title}</strong>
                <span>{task.type} / {task.source} / {task.status}</span>
              </div>
              <span>{task.durationMinutes} min</span>
            </div>
          ))}
        </section>

        <div className="actions">
          <button className="primary" disabled={!firstPendingTask} onClick={() => setActiveTaskId(firstPendingTask?.id ?? null)}>
            Start Training
          </button>
          <button
            className="secondary"
            onClick={() => {
              setRemoteDashboard(null);
              setResult(null);
            }}
          >
            Adjust calibration
          </button>
        </div>

        {activeTask?.type === "listening" && listeningExercise ? (
          <section className="active-task" aria-label="Listening Lab">
            <span>Listening Lab / {listeningLabState}</span>
            <strong>{listeningExercise.title}</strong>
            <p>{listeningExercise.context} English, one pass first. No subtitles.</p>

            {listeningLabState === "ready" ? (
              <button className="primary" onClick={() => void playListeningAudio(listeningExercise)}>
                Play once
              </button>
            ) : null}

            {listeningLabState === "recall" ? (
              <div className="recall-box">
                <label>
                  Your recall
                  <textarea
                    onChange={(event) => setListeningRecall(event.target.value)}
                    placeholder="Write what you understood in English or Chinese."
                    rows={4}
                    value={listeningRecall}
                  />
                </label>
                <button className="primary" disabled={!listeningRecall.trim()} onClick={() => void diagnoseAndSaveListening(activeTask, listeningExercise)}>
                  Show diagnosis
                </button>
              </div>
            ) : null}

            {listeningDiagnosis ? (
              <div className="diagnosis-list">
                {listeningDiagnosis.missedChunks.length === 0 ? (
                  <p>No target chunk missed. Good enough for today.</p>
                ) : listeningDiagnosis.missedChunks.map((chunk) => (
                  <div className="diagnosis-item" key={chunk.phrase}>
                    <span>{chunk.phrase}</span>
                    <strong>{chunk.reason}</strong>
                    <p>{chunk.evidence}</p>
                    <p>{chunk.nextAction}</p>
                  </div>
                ))}
                <div className="actions">
                  <button className="secondary" onClick={() => void playListeningAudio(listeningExercise, "replay")}>
                    Replay
                  </button>
                  {listeningSaveState === "failed" ? (
                    <button className="primary" onClick={() => void diagnoseAndSaveListening(activeTask, listeningExercise)}>
                      Retry save
                    </button>
                  ) : (
                    <button className="primary" disabled={!canCompleteListening(listeningSaveState)} onClick={() => completeTask(activeTask)}>
                      Save and complete
                    </button>
                  )}
                </div>
                {listeningSaveState !== "idle" ? (
                  <p>{listeningSaveCopy(listeningSaveState)}</p>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : activeTask ? (
          <section className="active-task" aria-label="Active task">
            <span>Now training</span>
            <strong>{activeTask.title}</strong>
            <p>{activeTask.targetWeakness.label}</p>
            <button className="secondary" onClick={() => completeTask(activeTask)}>
              Mark complete
            </button>
          </section>
        ) : null}
      </main>
    );
  }

  return (
    <main className="shell">
      <p className="eyebrow">Contract {CONTRACT_VERSION}</p>
      <h1>English Bootcamp</h1>
      <p className="lede">Set a small baseline so today's training can start with the right pressure.</p>

      <section className="panel" aria-label="First-run calibration">
        <label>
          Current level
          <select value={level} onChange={(event) => setLevel(event.target.value as CalibrationInput["level"])}>
            <option value="simple">Simple daily conversation</option>
            <option value="intermediate">Reads often, misses real speech</option>
            <option value="advanced">Can discuss work, needs speed</option>
          </select>
        </label>

        <label>
          Daily target
          <input
            max={45}
            min={15}
            onChange={(event) => setDailyMinutes(Number(event.target.value))}
            step={5}
            type="number"
            value={dailyMinutes}
          />
        </label>

        <label>
          Main goal
          <select value={goal} onChange={(event) => setGoal(event.target.value as CalibrationInput["goal"])}>
            <option value="work">Work communication</option>
            <option value="life">Daily life</option>
            <option value="video">Understand videos</option>
            <option value="mixed">Mixed</option>
          </select>
        </label>

        <div className="permission-row">
          <div>
            <strong>Microphone</strong>
            <span>{permissionCopy(permission)}</span>
          </div>
          <button className="secondary" disabled={permission === "requesting"} onClick={requestMicrophone}>
            {permission === "denied" ? "Retry" : "Check"}
          </button>
        </div>

        <div className="baseline">
          <div>
            <span>Listening baseline</span>
            <strong>Listen once without subtitles and recall the main idea.</strong>
          </div>
          <div>
            <span>Speaking baseline</span>
            <strong>Answer one practical work or daily-life question.</strong>
          </div>
        </div>

        <button className="primary" onClick={completeCalibration}>
          Create first plan
        </button>
      </section>
    </main>
  );
}

function permissionCopy(permission: PermissionState) {
  if (permission === "granted") {
    return "Ready for the speaking baseline.";
  }

  if (permission === "denied") {
    return "Permission was denied. You can retry or continue with text fallback.";
  }

  if (permission === "unsupported") {
    return "This browser cannot request microphone access here. Continue with text fallback.";
  }

  if (permission === "requesting") {
    return "Waiting for browser permission...";
  }

  return "Check access before the speaking baseline.";
}

function storageCopy(syncState: SyncState) {
  if (syncState === "synced") {
    return "D1 synced";
  }

  if (syncState === "syncing") {
    return "Syncing";
  }

  return "Local ready";
}

function baselineCopy(dashboard: DashboardState) {
  const trainedDays = dashboard.sevenDayBaseline.filter((day) => day.trainingMinutes > 0).length;

  if (trainedDays === 0) {
    return "Day 1 baseline";
  }

  return `${trainedDays}/7 active`;
}

function listeningSaveCopy(saveState: ListeningSaveState) {
  if (saveState === "saving") {
    return "Saving diagnosis...";
  }

  if (saveState === "saved") {
    return "Saved to your phrase memory.";
  }

  if (saveState === "local-only") {
    return "Saved locally for the next plan.";
  }

  if (saveState === "failed") {
    return "Could not save yet. Check the API connection and try again.";
  }

  return "";
}

function canCompleteListening(saveState: ListeningSaveState) {
  return saveState === "saved" || saveState === "local-only";
}

function mergeCompletedTaskIds(dashboard: DashboardState, completedTaskIds: string[]): DashboardState {
  const completedIds = new Set(completedTaskIds);

  return {
    ...dashboard,
    plan: {
      ...dashboard.plan,
      tasks: dashboard.plan.tasks.map((task) => ({
        ...task,
        status: completedIds.has(task.id) ? "complete" : task.status
      }))
    }
  };
}

function mergePhraseSignals(existing: PhrasePlanSignal[], incoming: PhrasePlanSignal[]) {
  const phrases = new Map(existing.map((signal) => [signal.id, signal]));

  for (const signal of incoming) {
    phrases.set(signal.id, signal);
  }

  return Array.from(phrases.values());
}

async function playProviderAudio(text: string) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return false;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/ai/tts`, {
      body: JSON.stringify({ text, format: "mp3" }),
      headers: {
        "Content-Type": "application/json"
      },
      method: "POST"
    });
    const payload = await response.json() as { ok: true; data: { audioUrl?: string; audioBase64?: string; contentType: string } } | { ok: false };

    if (!payload.ok) {
      return false;
    }

    const audioUrl = payload.data.audioUrl ?? (payload.data.audioBase64 ? `data:${payload.data.contentType};base64,${payload.data.audioBase64}` : null);
    if (!audioUrl) {
      return false;
    }

    await new Audio(audioUrl).play();
    return true;
  } catch {
    return false;
  }
}

function speakFallback(text: string) {
  if (!("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

async function loadListeningExercise(userId: string) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/listening/script?userId=${encodeURIComponent(userId)}`);
    if (!response.ok) {
      return null;
    }

    const payload = await response.json() as { ok: true; data: ListeningExercise } | { ok: false; error: string };
    return payload.ok ? payload.data : null;
  } catch {
    return null;
  }
}

async function saveListeningCompletion(completion: ListeningDiagnosis & { sessionId: string }): Promise<SaveOutcome> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return "local-only";
  }

  try {
    const response = await fetch(`${apiBaseUrl}/listening/complete`, {
      body: JSON.stringify(completion),
      headers: {
        "Content-Type": "application/json"
      },
      method: "POST"
    });

    return response.ok ? "remote-saved" : "failed";
  } catch {
    return "failed";
  }
}

async function loadRemoteDashboard(userId: string) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/dashboard?userId=${encodeURIComponent(userId)}`);
    if (!response.ok) {
      return null;
    }

    const payload = await response.json() as { ok: true; data: DashboardState } | { ok: false; error: string };
    return payload.ok ? payload.data : null;
  } catch {
    return null;
  }
}

async function syncCalibration(input: CalibrationInput) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return false;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/calibration`, {
      body: JSON.stringify(input),
      headers: {
        "Content-Type": "application/json"
      },
      method: "POST"
    });

    return response.ok;
  } catch {
    return false;
  }
}
