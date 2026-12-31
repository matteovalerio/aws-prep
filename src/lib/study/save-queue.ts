import type { QuestionUpdate } from "./session";

/** "closed": the session has ended and accepts nothing more. */
export type SaveStatus = "saved" | "saving" | "failed" | "closed";

/** Sends the changes to the questions of a session one at a time, so an older one never
    overwrites a newer one, and keeps those that fail. */
export class SaveQueue {
  private readonly waiting = new Map<number, QuestionUpdate>();
  private readonly listeners = new Set<() => void>();
  private running: Promise<boolean> | null = null;
  private currentStatus: SaveStatus = "saved";
  private changes = 0;

  /** `send` returns false when the session has ended, and throws when it should be tried again. */
  constructor(
    private readonly send: (position: number, change: QuestionUpdate) => Promise<boolean>,
  ) {}

  readonly status = (): SaveStatus => this.currentStatus;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Equal before and after a read of the server only if what was read is up to date.
      Null while the server still misses something. */
  savedVersion(): number | null {
    return this.currentStatus === "saved" ? this.changes : null;
  }

  /** Keeps the change until the server has it. */
  save(position: number, change: QuestionUpdate): void {
    this.changes += 1;
    this.waiting.set(position, { ...this.waiting.get(position), ...change });
    void this.flush();
  }

  /** Sends what is waiting. False if something could not be sent: it waits for the next try. */
  readonly flush = (): Promise<boolean> => {
    if (this.running) return this.running;
    if (this.waiting.size === 0) return Promise.resolve(true);
    this.running = this.run();
    return this.running;
  };

  private async run(): Promise<boolean> {
    this.setStatus("saving");
    const result = await this.sendAll();
    this.running = null;
    this.setStatus(result);
    return result !== "failed";
  }

  private async sendAll(): Promise<SaveStatus> {
    for (const [position, change] of this.waiting) {
      this.waiting.delete(position);
      try {
        if (await this.send(position, change)) continue;
        this.waiting.clear();
        return "closed";
      } catch {
        // What changed again in the meantime wins.
        this.waiting.set(position, { ...change, ...this.waiting.get(position) });
        return "failed";
      }
    }
    return "saved";
  }

  private setStatus(status: SaveStatus): void {
    this.currentStatus = status;
    for (const listener of this.listeners) listener();
  }
}
