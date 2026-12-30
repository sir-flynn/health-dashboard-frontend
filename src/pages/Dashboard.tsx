import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ApiError, api } from "../api";
import { Course } from "../components/Course";
import { DayPicker } from "../components/DayPicker";
import { HomeWorkouts } from "../components/HomeWorkouts";
import { repCourse } from "../lib/course";
import { clearSessionDrafts } from "../lib/draft";
import { capitalize, formatDate, weekdayOf, weightLabel } from "../lib/format";
import type { Overview } from "../types";

const HOME_COURSE = repCourse({ first: "lift", lift: 1.5, top: 0.5, lower: 2.5, rest: 0.5 }, Infinity);

export function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  async function load() {
    setError("");
    try {
      setData(await api.overview());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(err instanceof Error ? err.message : "The log did not load.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function start(dayId: string) {
    setBusy(true);
    setError("");
    try {
      const session = await api.createSession(dayId);
      navigate(`/workout/${session.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.activeSessionId) {
        navigate(`/workout/${err.activeSessionId}`);
        return;
      }
      setError(err instanceof Error ? err.message : "Could not start the session.");
    } finally {
      setBusy(false);
    }
  }

  async function discard(id: string) {
    setBusy(true);
    try {
      await api.abandon(id);
      clearSessionDrafts(id);
      setConfirmDiscard(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not discard that session.");
    } finally {
      setBusy(false);
    }
  }

  if (error && !data) {
    return (
      <main className="shell">
        <p className="error">{error}</p>
        <button className="primary" onClick={() => void load()}>
          Try again
        </button>
      </main>
    );
  }
  if (!data) return <main className="shell"><p className="suggestion">Loading the log</p></main>;

  if (data.needsSetup) return <Navigate to="/setup" replace />;

  const trained = new Set((data.gym ?? []).flatMap((day) => (day.doneOn ? [weekdayOf(day.doneOn)] : [])));
  const liftsIn = (home: boolean) => new Set(data.programme.days.filter((day) => Boolean(day.home) === home).flatMap((day) => day.slots.map((slot) => slot.exerciseId)));
  const [atHome, atGym] = [liftsIn(true), liftsIn(false)];
  const active = data.activeSession;
  const doneCount = active?.queue.filter((ex) => ex.status === "done").length ?? 0;

  return (
    <main className="shell">
      <header className="hero is-home">
        <Course course={HOME_COURSE} now={5.8} across={0.62} />
        <h1>{capitalize(data.weekday)}</h1>
        <p>{data.suggestion}</p>
      </header>
      <ol className="week">
        {data.programme.week.map((slot) => (
          <li key={slot.weekday} className={slot.weekday === data.weekday ? "is-today" : ""}>
            <span>{slot.weekday.slice(0, 1).toUpperCase()}</span>
            <small>{trained.has(slot.weekday) ? "Done" : slot.kind === "gym" ? "Gym" : slot.kind === "run" ? "Run" : "Rest"}</small>
          </li>
        ))}
      </ol>

      {data.run ? (
        <p className="last-run">
          <small>Last run, {formatDate(data.run.date)}</small>
          {data.run.text}
        </p>
      ) : null}

      {active ? (
        <section className="banner">
          <p>
            {active.title} is still open. {doneCount} of {active.queue.length} logged.
          </p>
          <div className="row-actions">
            <button className="primary" onClick={() => navigate(`/workout/${active.id}`)}>
              Continue
            </button>
            {confirmDiscard ? (
              <button className="danger" disabled={busy} onClick={() => void discard(active.id)}>
                Discard this session
              </button>
            ) : (
              <button className="ghost" onClick={() => setConfirmDiscard(true)}>
                Discard
              </button>
            )}
          </div>
        </section>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      <DayPicker data={data} busy={busy} onStart={(dayId) => void start(dayId)} />
      <HomeWorkouts data={data} busy={busy} onStart={(dayId) => void start(dayId)} />

      <section>
        <h2>Working weights</h2>
        <ul className="board">
          {data.programme.exercises.filter((ex) => atGym.has(ex.id) || !atHome.has(ex.id)).map((ex) => {
            const last = data.last?.[ex.id];
            return (
              <li key={ex.id} className="board-row">
                <div>
                  <strong>{ex.name}</strong>
                  {last ? (
                    <small>
                      {formatDate(last.date, last.dateLabel)}
                      {": "}
                      {last.summary}
                    </small>
                  ) : (
                    <small>No session logged yet</small>
                  )}
                </div>
                <b>{weightLabel(ex, ex.weightKg, ex.durationSec)}</b>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2>Sessions</h2>
        <ul className="recent">
          {(data.recent ?? []).map((session) => (
            <li key={session.id}>
              <button onClick={() => navigate(`/history/${session.id}`)}>
                <span>{formatDate(session.date, session.dateLabel)}</span>
                <strong>{session.title}</strong>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <button className="ghost" onClick={() => navigate("/plan")}>
        Change your workouts
      </button>
      <button className="ghost" onClick={() => navigate("/setup")}>
        Gym days and plates
      </button>
      <button className="ghost" onClick={() => navigate("/apple-health")}>
        Apple Health
      </button>
      <p className="goal">{data.programme.goal}</p>
    </main>
  );
}
