import type { Debrief, ExportedRun, HeartDetail, HeartStatus, HeartSync, HeartSynced, NewLift, Overview, Programme, RunLine, SaveBody, Session, Setup, Workout } from "./types";

const PIN_KEY = "hd-pin";

export function getPin(): string {
  return localStorage.getItem(PIN_KEY) || "";
}

export function setPin(pin: string) {
  localStorage.setItem(PIN_KEY, pin);
}

export function clearPin() {
  localStorage.removeItem(PIN_KEY);
}

export class ApiError extends Error {
  status: number;
  activeSessionId?: string;

  constructor(status: number, message: string, activeSessionId?: string) {
    super(message);
    this.status = status;
    this.activeSessionId = activeSessionId;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("content-type", "application/json");
  const pin = getPin();
  if (pin) headers.set("x-site-pin", pin);
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, "No signal. Stay on this page and try again.");
  }
  if (res.status === 401) {
    clearPin();
    window.dispatchEvent(new Event("hd-locked"));
    throw new ApiError(401, "That code is not right.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, body.error || "That did not save.", body.activeSessionId);
  }
  return body as T;
}

export const api = {
  overview: () => request<Overview>("/api/overview"),
  saveSetup: (setup: Setup, from: string[]) => request<Programme>("/api/setup", { method: "POST", body: JSON.stringify({ ...setup, from }) }),
  addDay: (workout: Workout) => request<Programme>("/api/days", { method: "POST", body: JSON.stringify(workout) }),
  saveDay: (dayId: string, from: Workout, to: Workout) => request<Programme>(`/api/days/${dayId}`, { method: "POST", body: JSON.stringify({ from, to }) }),
  removeDay: (dayId: string, from: Workout) => request<Programme>(`/api/days/${dayId}/remove`, { method: "POST", body: JSON.stringify(from) }),
  addLift: (lift: NewLift) => request<Programme>("/api/lifts", { method: "POST", body: JSON.stringify(lift) }),
  renameLift: (id: string, name: string) => request<Programme>(`/api/lifts/${id}`, { method: "POST", body: JSON.stringify({ name }) }),
  removeLift: (id: string) => request<Programme>(`/api/lifts/${id}`, { method: "DELETE" }),
  createSession: (dayId: string) =>
    request<Session>("/api/sessions", { method: "POST", body: JSON.stringify({ dayId }) }),
  session: (id: string) => request<Session>(`/api/sessions/${id}`),
  saveExercise: (sessionId: string, exerciseId: string, body: SaveBody) =>
    request<Session>(`/api/sessions/${sessionId}/exercises/${exerciseId}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  skipExercise: (sessionId: string, exerciseId: string) =>
    request<Session>(`/api/sessions/${sessionId}/exercises/${exerciseId}/skip`, { method: "POST" }),
  saveStack: (sessionId: string, exerciseId: string, weights: number[]) =>
    request<Session>(`/api/sessions/${sessionId}/exercises/${exerciseId}/stack`, {
      method: "POST",
      body: JSON.stringify({ weights }),
    }),
  swapExercise: (sessionId: string, exerciseId: string, toId: string) =>
    request<Session>(`/api/sessions/${sessionId}/exercises/${exerciseId}/swap`, {
      method: "POST",
      body: JSON.stringify({ toId }),
    }),
  saveNotes: (sessionId: string, notes: string) =>
    request<Session>(`/api/sessions/${sessionId}/notes`, { method: "POST", body: JSON.stringify({ notes }) }),
  rough: (sessionId: string, roughDay: boolean) =>
    request<Session>(`/api/sessions/${sessionId}/rough`, {
      method: "POST",
      body: JSON.stringify({ roughDay }),
    }),
  complete: (sessionId: string) =>
    request<Session>(`/api/sessions/${sessionId}/complete`, { method: "POST" }),
  abandon: (sessionId: string) => request<void>(`/api/sessions/${sessionId}`, { method: "DELETE" }),
  debrief: (sessionId: string) => request<Debrief>(`/api/sessions/${sessionId}/debrief`),
  heart: (sessionId: string) => request<HeartDetail>(`/api/sessions/${sessionId}/heart`),
  forgetHeart: (sessionId: string) => request<Session>(`/api/sessions/${sessionId}/heart`, { method: "DELETE" }),
  heartStatus: () => request<HeartStatus>("/api/apple-health"),
  syncHeart: (body: HeartSync) =>
    request<HeartSynced>("/api/apple-health/sync", { method: "POST", body: JSON.stringify(body) }),
  runs: () => request<RunLine[]>("/api/runs"),
  saveRuns: (runs: ExportedRun[]) => request<{ saved: number }>("/api/runs", { method: "POST", body: JSON.stringify({ runs }) }),
  removeRun: (start: number) => request<void>(`/api/runs/${start}`, { method: "DELETE" }),
  checkPin: async (pin: string) => {
    const res = await fetch("/api/overview", { headers: { "x-site-pin": pin } });
    if (res.status === 401) throw new ApiError(401, "That code is not right.");
    if (!res.ok) throw new ApiError(res.status, "The log did not answer.");
  },
};
