import { describe, expect, it, vi } from "vitest";
import { SaveQueue, type SaveStatus } from "../save-queue";
import type { QuestionUpdate } from "../session";

/** A server whose answers the test decides, one request at a time. */
function setUp() {
  const requests: {
    position: number;
    change: QuestionUpdate;
    accept: () => void;
    close: () => void;
    refuse: () => void;
  }[] = [];
  const statuses: SaveStatus[] = [];
  const queue = new SaveQueue(
    (position, change) =>
      new Promise<boolean>((resolve, reject) => {
        requests.push({
          position,
          change,
          accept: () => resolve(true),
          close: () => resolve(false),
          refuse: () => reject(new Error()),
        });
      }),
  );
  queue.subscribe(() => statuses.push(queue.status()));
  const request = (index: number) => vi.waitFor(() => requests[index] ?? Promise.reject());
  return { queue, requests, request, statuses };
}

describe("SaveQueue", () => {
  it("sends one change at a time and only the latest answer of a question", async () => {
    const { queue, requests, request, statuses } = setUp();
    queue.save(1, { answer: ["1"] });
    queue.save(1, { answer: ["2"] });
    queue.save(1, { answer: ["3"] });
    expect(requests).toHaveLength(1);

    (await request(0)).accept();
    (await request(1)).accept();
    expect(await queue.flush()).toBe(true);
    expect(requests.map(r => r.change)).toEqual([{ answer: ["1"] }, { answer: ["3"] }]);
    expect(statuses).toEqual(["saving", "saved"]);
  });

  it("keeps what could not be sent and sends it at the next try", async () => {
    const { queue, requests, request, statuses } = setUp();
    queue.save(1, { answer: ["1"] });
    queue.save(2, { flagged: true });
    (await request(0)).refuse();
    expect(await queue.flush()).toBe(false);
    expect(statuses.at(-1)).toBe("failed");

    const sent = queue.flush();
    (await request(1)).accept();
    (await request(2)).accept();
    expect(await sent).toBe(true);
    expect(requests.slice(1).map(r => [r.position, r.change])).toEqual([
      [2, { flagged: true }],
      [1, { answer: ["1"] }],
    ]);
  });

  it("does not let a failed answer replace a newer one", async () => {
    const { queue, requests, request } = setUp();
    queue.save(1, { answer: ["1"], flagged: true });
    queue.save(1, { answer: null });
    (await request(0)).refuse();
    expect(await queue.flush()).toBe(false);

    const sent = queue.flush();
    (await request(1)).accept();
    expect(await sent).toBe(true);
    expect(requests[1].change).toEqual({ answer: null, flagged: true });
  });

  it("has nothing to send at the start", async () => {
    const { queue, statuses } = setUp();
    expect(await queue.flush()).toBe(true);
    expect(statuses).toEqual([]);
  });

  it("gives up what is waiting once the session has ended", async () => {
    const { queue, requests, request } = setUp();
    queue.save(1, { answer: ["1"] });
    queue.save(2, { answer: ["1"] });
    (await request(0)).close();
    expect(await queue.flush()).toBe(true);
    expect(queue.status()).toBe("closed");
    expect(requests).toHaveLength(1);
  });

  it("tells whether something changed during a read of the server", async () => {
    const { queue, request } = setUp();
    const before = queue.savedVersion();
    expect(queue.savedVersion()).toBe(before);

    queue.save(1, { answer: ["1"] });
    expect(queue.savedVersion()).toBeNull();
    (await request(0)).accept();
    await queue.flush();
    expect(queue.savedVersion()).not.toBeNull();
    expect(queue.savedVersion()).not.toBe(before);
  });
});
