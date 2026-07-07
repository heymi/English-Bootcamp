import { CONTRACT_VERSION, createCalibrationResult, type CalibrationInput, type CalibrationResult } from "@english-bootcamp/contracts";
import { useEffect, useState } from "react";
import "./styles.css";

const storageKey = "english-bootcamp.calibration";

type PermissionState = "idle" | "requesting" | "granted" | "denied" | "unsupported";
type SyncState = "idle" | "syncing" | "synced" | "local-only";

export function App() {
  const [level, setLevel] = useState<CalibrationInput["level"]>("intermediate");
  const [dailyMinutes, setDailyMinutes] = useState(25);
  const [goal, setGoal] = useState<CalibrationInput["goal"]>("work");
  const [permission, setPermission] = useState<PermissionState>("idle");
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("idle");

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      setResult(JSON.parse(saved) as CalibrationResult);
    }
  }, []);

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
    setResult(calibration);
    setSyncState("syncing");

    const synced = await syncCalibration(input);
    setSyncState(synced ? "synced" : "local-only");
  }

  if (result) {
    return (
      <main className="shell">
        <p className="eyebrow">Contract {CONTRACT_VERSION}</p>
        <h1>Today</h1>
        <p className="lede">Your first plan is ready. It starts with baseline listening and speaking.</p>
        <section className="summary" aria-label="Calibration summary">
          <div>
            <span>Level</span>
            <strong>{result.user.currentLevel}</strong>
          </div>
          <div>
            <span>Daily target</span>
            <strong>{result.user.dailyMinutes} min</strong>
          </div>
          <div>
            <span>Initial signal</span>
            <strong>{result.baseline.initialWeakness.label}</strong>
          </div>
          <div>
            <span>Storage</span>
            <strong>{storageCopy(syncState)}</strong>
          </div>
        </section>
        <section aria-label="First daily plan">
          {result.plan.tasks.map((task) => (
            <div className="task-row" key={task.id}>
              <div>
                <strong>{task.title}</strong>
                <span>{task.type}</span>
              </div>
              <span>{task.durationMinutes} min</span>
            </div>
          ))}
        </section>
        <button className="secondary" onClick={() => setResult(null)}>
          Adjust calibration
        </button>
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
