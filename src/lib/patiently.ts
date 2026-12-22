import { ApiError } from "../api";

const TOO_MANY = 429;
/** The server takes about two requests a second. */
const PACE = 600;
const TRIES = 5;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs one of many requests in a row, and tries again when the server asks for a pause. */
export async function patiently<T>(send: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    await wait(PACE * attempt);
    try {
      return await send();
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== TOO_MANY || attempt === TRIES) throw err;
    }
  }
}
