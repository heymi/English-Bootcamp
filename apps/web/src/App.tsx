import {
  CONTRACT_VERSION,
  createCalibrationResult,
  createListeningExercise,
  createRuleBasedDashboard,
  createSpeakingPrompt,
  diagnoseListeningRecall,
  evaluateSpeakingAnswer,
  type CalibrationInput,
  type CalibrationResult,
  type DashboardState,
  type ListeningDiagnosis,
  type ListeningExercise,
  type PhraseBrainItem,
  type PhrasePlanSignal,
  type PlannedTrainingTask,
  type SessionResultSummary,
  type SpeakingEvaluation,
  type SpeakingPhraseCandidate,
  type SpeakingPrompt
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
type SpeakingTrainerState = "prompt" | "recording" | "manual" | "transcription" | "scoring" | "result";
type SpeakingSaveState = "idle" | "saving" | "saved" | "local-only" | "failed";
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
  const [phraseBrainItems, setPhraseBrainItems] = useState<PhraseBrainItem[]>([]);
  const [sessionResult, setSessionResult] = useState<SessionResultSummary | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [listeningExercise, setListeningExercise] = useState<ListeningExercise | null>(null);
  const [listeningLabState, setListeningLabState] = useState<ListeningLabState>("ready");
  const [listeningRecall, setListeningRecall] = useState("");
  const [listeningDiagnosis, setListeningDiagnosis] = useState<ListeningDiagnosis | null>(null);
  const [listeningSaveState, setListeningSaveState] = useState<ListeningSaveState>("idle");
  const [speakingPrompt, setSpeakingPrompt] = useState<SpeakingPrompt | null>(null);
  const [speakingTrainerState, setSpeakingTrainerState] = useState<SpeakingTrainerState>("prompt");
  const [speakingPromptShownAt, setSpeakingPromptShownAt] = useState(Date.now());
  const [speakingRecorder, setSpeakingRecorder] = useState<MediaRecorder | null>(null);
  const [speakingTranscript, setSpeakingTranscript] = useState("");
  const [speakingManualTranscript, setSpeakingManualTranscript] = useState("");
  const [speakingEvaluation, setSpeakingEvaluation] = useState<SpeakingEvaluation | null>(null);
  const [speakingAudioBase64, setSpeakingAudioBase64] = useState<string | null>(null);
  const [speakingSaveState, setSpeakingSaveState] = useState<SpeakingSaveState>("idle");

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
  const phraseBrain = phraseBrainItems.length > 0 ? phraseBrainItems : toLocalPhraseBrainItems(result?.user.id ?? "local-user", phraseSignals);

  useEffect(() => {
    if (!result) {
      return;
    }

    void loadRemoteDashboard(result.user.id).then(setRemoteDashboard);
    void loadPhraseBrain(result.user.id).then((phrases) => {
      if (phrases) {
        setPhraseBrainItems(phrases);
      }
    });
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

  useEffect(() => {
    if (!result || activeTask?.type !== "speaking") {
      return;
    }

    let cancelled = false;
    const fallbackPrompt = createSpeakingPrompt(result.user.id);

    setSpeakingPrompt(fallbackPrompt);
    setSpeakingTrainerState("prompt");
    setSpeakingPromptShownAt(Date.now());
    setSpeakingRecorder(null);
    setSpeakingTranscript("");
    setSpeakingManualTranscript("");
    setSpeakingEvaluation(null);
    setSpeakingAudioBase64(null);
    setSpeakingSaveState("idle");

    void loadSpeakingPrompt(result.user.id).then((remotePrompt) => {
      if (!cancelled && remotePrompt) {
        setSpeakingPrompt(remotePrompt);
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
    setPhraseBrainItems([]);
    setSessionResult(null);
    setActiveTaskId(null);
    setSyncState("syncing");

    const synced = await syncCalibration(input);
    setSyncState(synced ? "synced" : "local-only");
  }

  async function completeTask(task: PlannedTrainingTask) {
    if (task.type === "phrase-review" && task.targetWeakness.id) {
      const phrase = phraseBrain.find((item) => item.id === task.targetWeakness.id);
      if (phrase) {
        await reviewPhrase(phrase);
      }
    }

    const nextCompletedTaskIds = Array.from(new Set([...completedTaskIds, task.id]));

    window.localStorage.setItem(completedTaskIdsKey, JSON.stringify(nextCompletedTaskIds));
    setCompletedTaskIds(nextCompletedTaskIds);
    setActiveTaskId(null);

    if (dashboard && result && dashboard.plan.tasks.every((planTask) => nextCompletedTaskIds.includes(planTask.id))) {
      const completed = await completeDay(result.user.id, dashboard.date, dashboard, phraseBrain);
      setSessionResult(completed);
      setRemoteDashboard(await loadRemoteDashboard(result.user.id));
    }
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
      sessionId: toSessionRecordId(diagnosis.userId, task.id)
    });

    if (saveOutcome === "failed") {
      setListeningSaveState("failed");
      return;
    }

    window.localStorage.setItem(phraseSignalsKey, JSON.stringify(nextPhraseSignals));
    setPhraseSignals(nextPhraseSignals);

    if (saveOutcome === "remote-saved" && result) {
      const nextRemoteDashboard = await loadRemoteDashboard(result.user.id);
      const nextPhraseBrain = await loadPhraseBrain(result.user.id);
      setRemoteDashboard(nextRemoteDashboard);
      setPhraseBrainItems(nextPhraseBrain ?? []);
    } else {
      setRemoteDashboard(null);
    }

    setListeningSaveState(saveOutcome === "local-only" ? "local-only" : "saved");
  }

  async function startSpeakingRecording(task: PlannedTrainingTask, prompt: SpeakingPrompt) {
    const responseLatencyMs = Math.max(0, Date.now() - speakingPromptShownAt);

    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) {
      setSpeakingTrainerState("manual");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      });
      recorder.addEventListener("stop", () => {
        stream.getTracks().forEach((track) => track.stop());
        setSpeakingRecorder(null);
        void transcribeScoreAndSaveSpeaking(task, prompt, new Blob(chunks, { type: recorder.mimeType }), responseLatencyMs);
      });

      setSpeakingRecorder(recorder);
      setSpeakingTrainerState("recording");
      recorder.start();
    } catch {
      setSpeakingTrainerState("manual");
    }
  }

  function stopSpeakingRecording() {
    if (speakingRecorder?.state === "recording") {
      speakingRecorder.stop();
    }
  }

  async function transcribeScoreAndSaveSpeaking(
    task: PlannedTrainingTask,
    prompt: SpeakingPrompt,
    audioBlob: Blob | null,
    responseLatencyMs: number
  ) {
    setSpeakingTrainerState("transcription");
    const audioBase64 = audioBlob ? await blobToBase64(audioBlob) : null;
    setSpeakingAudioBase64(audioBase64);

    const transcript = await transcribeSpeakingAudio(audioBase64);
    if (!transcript?.trim()) {
      setSpeakingTrainerState("manual");
      return;
    }

    setSpeakingTranscript(transcript);
    setSpeakingTrainerState("scoring");

    const evaluation = evaluateSpeakingAnswer(prompt, transcript, responseLatencyMs);
    setSpeakingEvaluation(evaluation);
    setSpeakingTrainerState("result");
    await saveSpeakingResult(task, evaluation, audioBase64);
  }

  async function scoreManualSpeaking(task: PlannedTrainingTask, prompt: SpeakingPrompt) {
    const responseLatencyMs = Math.max(0, Date.now() - speakingPromptShownAt);
    const transcript = speakingManualTranscript.trim();

    if (!transcript) {
      return;
    }

    setSpeakingTranscript(transcript);
    setSpeakingAudioBase64(null);
    setSpeakingTrainerState("scoring");

    const evaluation = evaluateSpeakingAnswer(prompt, transcript, responseLatencyMs);
    setSpeakingEvaluation(evaluation);
    setSpeakingTrainerState("result");
    await saveSpeakingResult(task, evaluation, speakingAudioBase64);
  }

  async function saveSpeakingResult(task: PlannedTrainingTask, evaluation: SpeakingEvaluation, audioBase64: string | null) {
    setSpeakingSaveState("saving");
    const saveOutcome = await saveSpeakingCompletion({
      ...evaluation,
      sessionId: toSessionRecordId(evaluation.userId, task.id),
      audioBase64: audioBase64 ?? undefined
    });

    if (saveOutcome === "failed") {
      setSpeakingSaveState("failed");
      return;
    }

    const nextPhraseSignals = mergePhraseSignals(phraseSignals, phraseSignalsFromCandidates(evaluation.userId, evaluation.phraseCandidates));
    window.localStorage.setItem(phraseSignalsKey, JSON.stringify(nextPhraseSignals));
    setPhraseSignals(nextPhraseSignals);

    if (saveOutcome === "remote-saved" && result) {
      const nextRemoteDashboard = await loadRemoteDashboard(result.user.id);
      const nextPhraseBrain = await loadPhraseBrain(result.user.id);
      setRemoteDashboard(nextRemoteDashboard);
      setPhraseBrainItems(nextPhraseBrain ?? []);
    } else {
      setRemoteDashboard(null);
    }

    setSpeakingSaveState(saveOutcome === "local-only" ? "local-only" : "saved");
  }

  async function reviewPhrase(item: PhraseBrainItem) {
    const reviewed = await reviewPhraseRemote(item.id, "success");
    const nextPhraseSignals = phraseSignals.map((signal) => (
      signal.id === item.id
        ? { ...signal, due: false, status: "stable" as const }
        : signal
    ));

    window.localStorage.setItem(phraseSignalsKey, JSON.stringify(nextPhraseSignals));
    setPhraseSignals(nextPhraseSignals);

    if (reviewed) {
      setPhraseBrainItems((items) => items.map((phrase) => phrase.id === reviewed.id ? reviewed : phrase));

      if (result) {
        setRemoteDashboard(await loadRemoteDashboard(result.user.id));
      }
    } else {
      setPhraseBrainItems((items) => items.map((phrase) => phrase.id === item.id ? { ...phrase, status: "stable" } : phrase));
      setRemoteDashboard(null);
    }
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

        {sessionResult ? (
          <section className="result-panel" aria-label="Session result">
            <div className="section-heading">
              <span>Today saved</span>
              <strong>{sessionResult.totalMinutes} min</strong>
            </div>
            <div className="result-grid">
              <div>
                <span>Strongest signal</span>
                <strong>{sessionResult.strongestSignal}</strong>
              </div>
              <div>
                <span>Main weakness</span>
                <strong>{sessionResult.mainWeakness}</strong>
              </div>
              <div>
                <span>Saved chunks</span>
                <strong>{sessionResult.savedPhraseCount}</strong>
              </div>
            </div>
            <p>{sessionResult.tomorrowHint}</p>
            <div className="trend-bars" aria-label="7-day progress">
              {dashboard.sevenDayBaseline.map((day) => (
                <div className="trend-day" key={day.date}>
                  <span style={{ height: `${Math.max(8, day.trainingMinutes * 3)}px` }} />
                  <small>{day.date.slice(5)}</small>
                </div>
              ))}
            </div>
          </section>
        ) : null}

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

        <section aria-label="Phrase Brain">
          <div className="section-heading">
            <span>Phrase Brain</span>
            <strong>{phraseBrain.length} saved chunks</strong>
          </div>
          {phraseBrain.slice(0, 5).map((phrase) => (
            <div className="phrase-row" key={phrase.id}>
              <div>
                <strong>{phrase.phrase}</strong>
                <span>{phrase.source} / {phrase.status} / review {shortDate(phrase.nextReviewAt)}</span>
                <p>{phrase.meaning}</p>
              </div>
              <button className="secondary" onClick={() => void reviewPhrase(phrase)}>
                Review
              </button>
            </div>
          ))}
          {phraseBrain.length === 0 ? (
            <p className="empty-state">Saved chunks will appear after listening or speaking sessions.</p>
          ) : null}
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
                    <button className="primary" disabled={!canCompleteListening(listeningSaveState)} onClick={() => void completeTask(activeTask)}>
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
        ) : activeTask?.type === "speaking" && speakingPrompt ? (
          <section className="active-task" aria-label="Speaking Trainer">
            <span>Speaking Trainer / {speakingTrainerState}</span>
            <strong>{speakingPrompt.title}</strong>
            <p>{speakingPrompt.question}</p>

            {speakingTrainerState === "prompt" ? (
              <button className="primary" onClick={() => void startSpeakingRecording(activeTask, speakingPrompt)}>
                Start recording
              </button>
            ) : null}

            {speakingTrainerState === "recording" ? (
              <div className="recall-box">
                <strong>Recording...</strong>
                <button className="primary" onClick={stopSpeakingRecording}>
                  Stop and score
                </button>
              </div>
            ) : null}

            {speakingTrainerState === "manual" ? (
              <div className="recall-box">
                <label>
                  Your spoken answer
                  <textarea
                    onChange={(event) => setSpeakingManualTranscript(event.target.value)}
                    placeholder="Type what you answered out loud."
                    rows={4}
                    value={speakingManualTranscript}
                  />
                </label>
                <button className="primary" disabled={!speakingManualTranscript.trim()} onClick={() => void scoreManualSpeaking(activeTask, speakingPrompt)}>
                  Score answer
                </button>
              </div>
            ) : null}

            {speakingTrainerState === "transcription" || speakingTrainerState === "scoring" ? (
              <p>{speakingTrainerState === "transcription" ? "Transcribing answer..." : "Scoring answer..."}</p>
            ) : null}

            {speakingEvaluation ? (
              <div className="diagnosis-list">
                <div className="score-grid">
                  <div>
                    <span>Fluency</span>
                    <strong>{speakingEvaluation.scores.fluency}</strong>
                  </div>
                  <div>
                    <span>Pronunciation</span>
                    <strong>{speakingEvaluation.scores.pronunciation}</strong>
                  </div>
                  <div>
                    <span>Naturalness</span>
                    <strong>{speakingEvaluation.scores.naturalness}</strong>
                  </div>
                  <div>
                    <span>Grammar</span>
                    <strong>{speakingEvaluation.scores.grammar}</strong>
                  </div>
                </div>
                <div className="diagnosis-item">
                  <span>Latency</span>
                  <strong>{Math.round(speakingEvaluation.responseLatencyMs / 100) / 10}s</strong>
                  <p>{speakingTranscript}</p>
                </div>
                <div className="diagnosis-item">
                  <span>Improved answer</span>
                  <strong>{speakingEvaluation.suggestedAnswer}</strong>
                </div>
                {speakingEvaluation.phraseCandidates.map((candidate) => (
                  <div className="diagnosis-item" key={candidate.phrase}>
                    <span>{candidate.phrase}</span>
                    <strong>{candidate.meaning}</strong>
                    <p>{candidate.example}</p>
                  </div>
                ))}
                <div className="actions">
                  {speakingSaveState === "failed" ? (
                    <button className="primary" onClick={() => void saveSpeakingResult(activeTask, speakingEvaluation, speakingAudioBase64)}>
                      Retry save
                    </button>
                  ) : (
                    <button className="primary" disabled={!canCompleteSpeaking(speakingSaveState)} onClick={() => void completeTask(activeTask)}>
                      Save and complete
                    </button>
                  )}
                </div>
                {speakingSaveState !== "idle" ? (
                  <p>{speakingSaveCopy(speakingSaveState)}</p>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : activeTask ? (
          <section className="active-task" aria-label="Active task">
            <span>Now training</span>
            <strong>{activeTask.title}</strong>
            <p>{activeTask.targetWeakness.label}</p>
            <button className="secondary" onClick={() => void completeTask(activeTask)}>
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

function speakingSaveCopy(saveState: SpeakingSaveState) {
  if (saveState === "saving") {
    return "Saving speaking record...";
  }

  if (saveState === "saved") {
    return "Saved to your speaking history.";
  }

  if (saveState === "local-only") {
    return "Saved locally for the next plan.";
  }

  if (saveState === "failed") {
    return "Could not save yet. Check the API connection and try again.";
  }

  return "";
}

function canCompleteSpeaking(saveState: SpeakingSaveState) {
  return saveState === "saved" || saveState === "local-only";
}

function shortDate(value: string) {
  return value.slice(5, 10);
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

function phraseSignalsFromCandidates(userId: string, candidates: SpeakingPhraseCandidate[]): PhrasePlanSignal[] {
  return candidates.map((candidate) => ({
    id: `${userId}-phrase-${slugify(candidate.phrase)}`,
    phrase: candidate.phrase,
    due: true,
    status: "new"
  }));
}

function toLocalPhraseBrainItems(userId: string, signals: PhrasePlanSignal[]): PhraseBrainItem[] {
  return signals.map((signal) => ({
    id: signal.id,
    userId,
    phrase: signal.phrase,
    meaning: "Saved from your training session.",
    example: "",
    source: "manual",
    recognitionLevel: 1,
    hearingLevel: 1,
    usageLevel: 0,
    status: signal.status,
    nextReviewAt: signal.due ? "2026-07-07T00:00:00.000Z" : "2026-07-14T00:00:00.000Z"
  }));
}

function toSessionRecordId(userId: string, taskId: string) {
  return `${userId}-${taskId}`;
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

async function loadSpeakingPrompt(userId: string) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/speaking/prompt?userId=${encodeURIComponent(userId)}`);
    if (!response.ok) {
      return null;
    }

    const payload = await response.json() as { ok: true; data: SpeakingPrompt } | { ok: false; error: string };
    return payload.ok ? payload.data : null;
  } catch {
    return null;
  }
}

async function loadPhraseBrain(userId: string) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/phrases?userId=${encodeURIComponent(userId)}`);
    if (!response.ok) {
      return null;
    }

    const payload = await response.json() as { ok: true; data: PhraseBrainItem[] } | { ok: false; error: string };
    return payload.ok ? payload.data : null;
  } catch {
    return null;
  }
}

async function reviewPhraseRemote(phraseId: string, outcome: "success" | "fail") {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/phrases/review`, {
      body: JSON.stringify({ phraseId, outcome }),
      headers: {
        "Content-Type": "application/json"
      },
      method: "POST"
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json() as { ok: true; data: PhraseBrainItem } | { ok: false; error: string };
    return payload.ok ? payload.data : null;
  } catch {
    return null;
  }
}

async function completeDay(userId: string, date: string, dashboard: DashboardState, phraseBrain: PhraseBrainItem[]): Promise<SessionResultSummary> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (apiBaseUrl) {
    try {
      const response = await fetch(`${apiBaseUrl}/progress/complete-day`, {
        body: JSON.stringify({ userId, date }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "POST"
      });

      if (response.ok) {
        const payload = await response.json() as { ok: true; data: SessionResultSummary } | { ok: false };
        if (payload.ok) {
          return payload.data;
        }
      }
    } catch {
      // Fall through to local summary.
    }
  }

  const mainWeakness = dashboard.topWeaknesses[0]?.label ?? "No active weakness";
  const savedPhrase = phraseBrain[0]?.phrase;

  return {
    userId,
    date,
    totalMinutes: dashboard.plan.totalMinutes,
    strongestSignal: savedPhrase ? `Saved chunk: ${savedPhrase}` : "Baseline completed",
    mainWeakness,
    savedPhraseCount: phraseBrain.length,
    tomorrowHint: savedPhrase ? `Start with "${savedPhrase}" tomorrow.` : `Keep pressure on ${mainWeakness}.`
  };
}

async function transcribeSpeakingAudio(audioBase64: string | null) {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl || !audioBase64) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/ai/stt`, {
      body: JSON.stringify({ audioBase64, language: "en" }),
      headers: {
        "Content-Type": "application/json"
      },
      method: "POST"
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json() as { ok: true; data: { transcript: string } } | { ok: false };
    return payload.ok ? payload.data.transcript : null;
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

async function saveSpeakingCompletion(completion: SpeakingEvaluation & { sessionId: string; audioBase64?: string }): Promise<SaveOutcome> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!apiBaseUrl) {
    return "local-only";
  }

  try {
    const response = await fetch(`${apiBaseUrl}/speaking/complete`, {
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

async function blobToBase64(blob: Blob) {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener("error", () => reject(new Error("Unable to read audio blob")));
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.readAsDataURL(blob);
  });

  return dataUrl.split(",")[1] ?? "";
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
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
