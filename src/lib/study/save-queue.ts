import type { QuestionUpdate } from "./session";

export type SaveStatus = "saved" | "saving" | "failed";

export interface SaveQueue {
  /** Keeps the change until the server has it. */
  save(position: number, change: QuestionUpdate): void;
  /** Sends what is waiting. False if something could not be sent: it waits for the next try. */
  flush(): Promise<boolean>;
}

/** Sends the changes to the questions one at a time, so an older one never overwrites a
    newer one, and keeps those that fail. */
export function createSaveQueue(
  send: (position: number, change: QuestionUpdate) => Promise<unknown>,
  onStatus: (status: SaveStatus) => void,
): SaveQueue {
  const waiting = new Map<number, QuestionUpdate>();
  let running: Promise<boolean> | null = null;

  async function sendAll(): Promise<boolean> {
    for (const [position, change] of waiting) {
      waiting.delete(position);
      try {
        await send(position, change);
      } catch {
        // What changed again in the meantime wins.
        waiting.set(position, { ...change, ...waiting.get(position) });
        return false;
      }
    }
    return true;
  }

  async function run(): Promise<boolean> {
    onStatus("saving");
    const sent = await sendAll();
    running = null;
    onStatus(sent ? "saved" : "failed");
    return sent;
  }

  function flush(): Promise<boolean> {
    if (running) return running;
    if (waiting.size === 0) return Promise.resolve(true);
    running = run();
    return running;
  }

  return {
    save(position, change) {
      waiting.set(position, { ...waiting.get(position), ...change });
      void flush();
    },
    flush,
  };
}
