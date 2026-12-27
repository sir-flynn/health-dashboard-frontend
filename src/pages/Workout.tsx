import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ApiError, api } from "../api";
import { ExercisePane } from "../components/ExercisePane";
import { RestBar } from "../components/RestBar";
import { Summary } from "../components/Summary";
import { clearSessionDrafts, readDraft, readNotesDraft, writeNotesDraft } from "../lib/draft";
import { rangeLabel, weightLabel } from "../lib/format";
import { shiftRest, type Rest } from "../lib/rest";
import { liftSeconds } from "../lib/timeLeft";
import { useWakeLock } from "../lib/useWakeLock";
import type { SaveBody, Session, SessionExercise } from "../types";

export function Workout() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [summary, setSummary] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState("");
  const [rest, setRest] = useState<Rest | null>(null);

  useWakeLock();

  const adjustRest = (delta: number) => setRest((current) => current && shiftRest(current, delta, Date.now()));
  const markRung = useCallback(() => setRest((current) => current && { ...current, rung: true }), []);

  useEffect(() => {
    let gone = false;
    api.session(id)
      .then((loaded) => {
        if (gone) return;
        setSession(loaded);
        setNotes(readNotesDraft(loaded.id) ?? loaded.notes ?? "");
        const pending = loaded.queue.findIndex((exercise) => exercise.status !== "done");
        setIndex(pending === -1 ? 0 : pending);
        setSummary(pending === -1);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : "The session did not load.");
      });
    return () => {
      gone = true;
    };
  }, [id]);

  async function run(work: () => Promise<void>): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await work();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (error && !session) {
    return (
      <main className="shell">
        <p className="error">{error}</p>
        <button className="primary" onClick={() => navigate("/")}>Back</button>
      </main>
    );
  }
  if (!session) return <main className="shell"><p className="suggestion">Loading the session</p></main>;

  const logged = session.queue.filter((exercise) => exercise.status === "done").length;

  async function toggleRough() {
    await run(async () => {
      setSession(await api.rough(session!.id, !session!.roughDay));
    });
  }

  /** A set that is done but not rated would be lost, so this goes back to it. */
  function askForRating(): boolean {
    const waiting = session!.queue.findIndex(
      ({ exerciseId, status }) => status !== "done" && readDraft(session!.id, exerciseId)?.sets.some((set) => set.at && set.rir === undefined),
    );
    if (waiting === -1) return false;
    setIndex(waiting);
    setSummary(false);
    setError(`Say how your last set of ${session!.queue[waiting].name} felt first.`);
    return true;
  }

  async function endSession() {
    if (askForRating()) return;
    await run(async () => {
      setSession(await saveRatedSets(session!));
      setSummary(true);
    });
  }

  async function finish() {
    if (askForRating()) return;
    await run(async () => {
      await saveRatedSets(session!);
      if (notes.trim() !== (session!.notes || "")) await api.saveNotes(session!.id, notes);
      await api.complete(session!.id);
      clearSessionDrafts(session!.id);
      navigate(`/history/${session!.id}`, { replace: true });
    });
  }

  if (summary) {
    return (
      <main className="shell summary">
        <header className="topbar">
          <button className="text" onClick={() => navigate("/")}>Close</button>
          <button className={session.roughDay ? "text is-on" : "text"} disabled={busy} onClick={() => void toggleRough()}>
            {session.roughDay ? "Rough day on" : "Rough day"}
          </button>
        </header>
        <Summary
          session={session}
          notes={notes}
          busy={busy}
          error={error}
          onNotes={(text) => {
            setNotes(text);
            writeNotesDraft(session.id, text);
          }}
          onReturn={() => {
            setIndex(session.queue.findIndex((exercise) => exercise.status !== "done"));
            setSummary(false);
          }}
          onFinish={() => void finish()}
        />
      </main>
    );
  }

  const exercise = session.queue[index];
  const timeLeft = (resting: number) => {
    const log = readDraft(session.id, exercise.exerciseId);
    return log ? liftSeconds(exercise, log, resting) : resting;
  };
  const upcoming = nextExercise(session.queue, index);
  const anotherLeft = session.queue.some((item, itemIndex) => itemIndex !== index && item.status !== "done");
  const later = session.queue
    .filter((item) => item.status === "deferred" && item.exerciseId !== upcoming?.exerciseId)
    .map((item) => item.name)
    .join(", ");

  return (
    <main className="shell workout">
      <div className="top">
        <header className="topbar">
          <button className="text" onClick={() => navigate("/")}>Close</button>
          <div className="top-actions">
            {index > 0 ? (
              <button className="text" onClick={() => setIndex(index - 1)}>Back</button>
            ) : null}
            <button className={session.roughDay ? "text is-on" : "text"} disabled={busy} onClick={() => void toggleRough()}>
              {session.roughDay ? "Rough day on" : "Rough day"}
            </button>
            {logged > 0 ? (
              <button className="text" disabled={busy} onClick={() => void endSession()}>End session</button>
            ) : null}
          </div>
        </header>
        {rest ? <RestBar key={rest.startedAt} rest={rest} timeLeft={timeLeft} onAdjust={adjustRest} onRung={markRung} onStop={() => setRest(null)} /> : null}
      </div>
      <div className="segments" aria-hidden="true">
        {session.queue.map((item, itemIndex) => (
          <span
            key={item.exerciseId}
            className={item.status === "done" ? "is-done" : itemIndex === index ? "is-now" : item.status === "deferred" ? "is-later" : ""}
          />
        ))}
      </div>
      <ExercisePane
        key={`${exercise.exerciseId}:${index}:${exercise.status}`}
        sessionId={session.id}
        exercise={exercise}
        position={`${index + 1} of ${session.queue.length}`}
        upNext={{
          heading: upcoming?.status === "deferred" ? "Come back to" : "Next up",
          name: upcoming ? upcoming.name : "Finish",
          detail: upcoming ? previewDetail(upcoming) : "Save this and add your notes",
          later,
        }}
        busy={busy}
        error={error}
        canSkip={exercise.status !== "done" && anotherLeft}
        rest={rest}
        onRest={setRest}
        onAdjustRest={adjustRest}
        onSkip={async () => {
          await run(async () => {
            const saved = await api.skipExercise(session.id, exercise.exerciseId);
            setSession(saved);
            const pending = saved.queue.findIndex((item) => item.status !== "done");
            setIndex(pending === -1 ? 0 : pending);
          });
        }}
        onSwap={async (toId) => {
          await run(async () => setSession(await api.swapExercise(session.id, exercise.exerciseId, toId)));
        }}
        onStack={async (weights) => {
          let saved: Session | undefined;
          await run(async () => {
            saved = await api.saveStack(session.id, exercise.exerciseId, weights);
            setSession(saved);
          });
          return saved?.queue.find((item) => item.exerciseId === exercise.exerciseId);
        }}
        onSave={(body) =>
          run(async () => {
            const saved = await saveAndAdvance(session, index, exercise, body);
            setSession(saved.session);
            if (saved.summary) setSummary(true);
            else setIndex(saved.index);
            window.scrollTo(0, 0);
          })
        }
      />
    </main>
  );
}

/** Logs the sets that were rated on lifts where Next was never tapped, so ending early does not lose them. */
async function saveRatedSets(session: Session): Promise<Session> {
  let saved = session;
  for (const { exerciseId, status } of session.queue) {
    const draft = status === "done" ? null : readDraft(session.id, exerciseId);
    const sets = draft?.sets.filter((set) => set.rir !== undefined) ?? [];
    if (!draft || !sets.length) continue;
    saved = await api.saveExercise(session.id, exerciseId, {
      warmups: draft.warmups.slice(0, draft.warmed),
      sets,
      feedback: draft.feedback,
    });
  }
  return saved;
}

async function saveAndAdvance(
  session: Session,
  index: number,
  exercise: SessionExercise,
  body: SaveBody,
): Promise<{ session: Session; index: number; summary: boolean }> {
  const saved = await api.saveExercise(session.id, exercise.exerciseId, body);
  const wasDone = exercise.status === "done";
  if (wasDone && index < saved.queue.length - 1) {
    return { session: saved, index: index + 1, summary: false };
  }
  const upcoming = nextExercise(saved.queue, index);
  if (!upcoming) return { session: saved, index, summary: true };
  return { session: saved, index: saved.queue.findIndex((item) => item.exerciseId === upcoming.exerciseId), summary: false };
}

function nextExercise(queue: SessionExercise[], index: number): SessionExercise | null {
  for (let i = index + 1; i < queue.length; i++) {
    if (queue[i].status !== "done") return queue[i];
  }
  for (let i = 0; i < index; i++) {
    if (queue[i].status !== "done") return queue[i];
  }
  return null;
}

function previewDetail(exercise: SessionExercise): string {
  const load = weightLabel(exercise, exercise.baselineWeight, exercise.durationSec);
  const range = rangeLabel(exercise.sets, exercise.repMin, exercise.repMax, exercise.loadMode, exercise.durationSec);
  if (exercise.loadMode === "bodyweight" || exercise.loadMode === "seconds") return range;
  return `${load}, ${range}`;
}
