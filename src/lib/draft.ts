import type { SetResult, Warmup } from "../types";

/** Sets that are typed but not saved, so a reload or a locked phone does not lose them. */
export interface Draft {
  warmups: Warmup[];
  warmed: number;
  /** The rest of the warm-up was skipped. */
  skipped?: boolean;
  sets: SetResult[];
  feedback: string;
}

const PREFIX = "hd-draft";

function key(sessionId: string, exerciseId: string): string {
  return `${PREFIX}:${sessionId}:${exerciseId}`;
}

export function readDraft(sessionId: string, exerciseId: string): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(key(sessionId, exerciseId)) || "null");
    return Array.isArray(draft?.sets) && Array.isArray(draft?.warmups) ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(sessionId: string, exerciseId: string, draft: Draft) {
  localStorage.setItem(key(sessionId, exerciseId), JSON.stringify(draft));
}

export function clearDraft(sessionId: string, exerciseId: string) {
  localStorage.removeItem(key(sessionId, exerciseId));
}

const NOTES = "workout-notes";

/** Null when nothing is waiting to be saved. An empty string means the note was cleared. */
export function readNotesDraft(sessionId: string): string | null {
  return localStorage.getItem(key(sessionId, NOTES));
}

export function writeNotesDraft(sessionId: string, notes: string) {
  localStorage.setItem(key(sessionId, NOTES), notes);
}

export function clearSessionDrafts(sessionId: string) {
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith(`${PREFIX}:${sessionId}:`)) localStorage.removeItem(name);
  }
}
