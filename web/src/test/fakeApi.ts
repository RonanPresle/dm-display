import type { Fetch } from "../utils/apiResponse";

/** What every game-data endpoint serves until a test says otherwise. */
const EMPTY_BODIES: Record<string, unknown> = {
  "/api/worlds": { worlds: [], warnings: [] },
  "/api/rules": {
    states: [],
    qualities: [],
    criticalInjuries: [],
    warnings: [],
  },
  "/api/talents": { talents: [], warnings: [] },
  "/api/npcs": { npcs: [], warnings: [] },
  "/api/music": { tracks: [], warnings: [] },
  "/api/translations": { complete: true, coverage: [], missing: [] },
  "/api/skills": { skills: [], warnings: [] },
  "/api/illustrations": { illustrations: [], warnings: [] },
};

type Reply = { body: unknown; status: number } | "unreachable";

/**
 * An in-memory API keyed by URL. Like the real `fetch`, it rejects when the
 * request is aborted and replies with a fresh `Response` on every call. A
 * URL it does not know is unreachable.
 */
export function fakeApi() {
  const replies = new Map<string, Reply>(
    Object.entries(EMPTY_BODIES).map(([url, body]) => [
      url,
      { body, status: 200 },
    ]),
  );
  const held = new Map<string, Promise<void>>();
  const calls: string[] = [];

  const fetch: Fetch = async (url, init) => {
    calls.push(url);
    await held.get(url);
    if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const reply = replies.get(url) ?? "unreachable";
    if (reply === "unreachable") throw new TypeError("Failed to fetch");
    return Response.json(reply.body, { status: reply.status });
  };

  return {
    fetch,
    /** The URLs requested so far, in order. */
    calls,
    /** Serves `body` at `url` from now on. */
    serve: (url: string, body: unknown, status = 200) =>
      void replies.set(url, { body, status }),
    /** Serves an API error body with `code` at `url` from now on. */
    fail: (url: string, code: string, status = 500) =>
      void replies.set(url, { body: { error: { code, params: {} } }, status }),
    unreachable: (url: string) => void replies.set(url, "unreachable"),
    /** Holds every request to `url` until the returned release is called. */
    hold: (url: string) => {
      let release!: () => void;
      held.set(
        url,
        new Promise<void>((r) => {
          release = r;
        }),
      );
      return () => {
        held.delete(url);
        release();
      };
    },
  };
}
