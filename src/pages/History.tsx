import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ApiError, api } from "../api";
import { DebriefPanel } from "../components/DebriefPanel";
import { HeartPanel } from "../components/HeartPanel";
import { NoteField } from "../components/NoteField";
import { useDebrief } from "../lib/useDebrief";
import { formatDate, kindLabel, pulseLabel, reserveLabel, setLabel, unitOf, warmupLine } from "../lib/format";
import type { ExerciseHeart, HeartDetail, Session, SessionExercise } from "../types";

export function History() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [heart, setHeart] = useState<HeartDetail | null>(null);

  const synced = session?.heart?.readings ? session.heart.syncedAt : "";
  const reload = useCallback(async () => setSession(await api.session(id)), [id]);
  const debrief = useDebrief(session, reload);

  useEffect(() => {
    api.session(id)
      .then((loaded) => {
        setSession(loaded);
        setNotes(loaded.notes || "");
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : "That session did not load.");
      });
  }, [id]);

  useEffect(() => {
    if (!synced) return;
    let gone = false;
    api.heart(id)
      .then((detail) => {
        if (!gone) setHeart(detail);
      })
      .catch(() => setHeart(null)); // The figures still show without the chart.
    return () => {
      gone = true;
    };
  }, [id, synced]);

  async function saveNotes() {
    setSaving(true);
    setError("");
    try {
      const saved = await api.saveNotes(id, notes);
      setSession(saved);
      setNotes(saved.notes || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The note did not save.");
    } finally {
      setSaving(false);
    }
  }

  async function forgetHeart() {
    setError("");
    try {
      setSession(await api.forgetHeart(id));
      setHeart(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The health data was not deleted.");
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

  return (
    <main className="shell summary">
      <header className="topbar">
        <button className="text" onClick={() => navigate("/")}>Close</button>
        {session.status === "in_progress" ? (
          <button className="text" onClick={() => navigate(`/workout/${session.id}`)}>Continue</button>
        ) : null}
      </header>
      <p className="slot-sub">{formatDate(session.date, session.dateLabel)}</p>
      <h1>{session.title}</h1>
      <p className="suggestion">{kindLabel(session.kind)}</p>
      {debrief?.headline ? <DebriefPanel debrief={debrief} /> : null}
      {session.heart ? <HeartPanel summary={session.heart} unit={unitOf(session)} detail={heart} onForget={forgetHeart} /> : null}
      <NoteField label="Notes on this workout" hint="How you felt, and anything to change" value={notes} onChange={setNotes} />
      {notes.trim() !== (session.notes || "") ? (
        <button className="primary" disabled={saving} onClick={() => void saveNotes()}>
          Save note
        </button>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
      <ul className="history">
        {session.queue.map((exercise) => (
          <li key={exercise.exerciseId}>
            <h2>{exercise.name}</h2>
            <Logged exercise={exercise} heart={heart?.exercises.find((item) => item.exerciseId === exercise.exerciseId)} />
            {exercise.adjustment ? <p>{exercise.adjustment}</p> : null}
            {exercise.feedback ? <p className="said">{exercise.feedback}</p> : null}
          </li>
        ))}
      </ul>
    </main>
  );
}

function Logged({ exercise, heart }: { exercise: SessionExercise; heart?: ExerciseHeart }) {
  const warmups = exercise.actualWarmups || [];
  const sets = exercise.actualSets || [];
  if (!warmups.length && !sets.length) return <p className="slot-sub">No numbers were written down.</p>;
  const timed = exercise.loadMode === "seconds";
  const bpm = sets.find((set) => set.bpm)?.bpm;
  return (
    <>
      {warmups.length ? <p className="slot-sub">Warm-up {warmupLine(warmups, unitOf(exercise))}</p> : null}
      <ul className="logged">
        {sets.map((set, index) => (
          <li key={index}>
            <strong>{setLabel(exercise, set)}</strong>
            <small>{[set.rir === undefined ? "" : reserveLabel(set.rir, timed), pulseLabel(heart?.sets?.[index])].filter(Boolean).join(", ")}</small>
          </li>
        ))}
      </ul>
      {heart ? (
        <p className="slot-sub">
          Heart rate peaked at {heart.peak}, average {heart.average}
        </p>
      ) : null}
      {bpm ? <p className="slot-sub">{bpm} bpm, 45 seconds after set 1</p> : null}
    </>
  );
}
