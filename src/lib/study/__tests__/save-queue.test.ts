import { describe, expect, it, vi } from "vitest";
import { createSaveQueue, type SaveStatus } from "../save-queue";
import type { QuestionUpdate } from "../session";

/** A server whose answers the test decides, one request at a time. */
function setUp() {
  const requests: {
    position: number;
    change: QuestionUpdate;
    accept: () => void;
    refuse: () => void;
  }[] = [];
  const statuses: SaveStatus[] = [];
  const queue = createSaveQueue(
    (position, change) =>
      new Promise<void>((resolve, reject) => {
        requests.push({ position, change, accept: resolve, refuse: () => reject(new Error()) });
      }),
    status => statuses.push(status),
  );
  const request = (index: number) => vi.waitFor(() => requests[index] ?? Promise.reject());
  return { queue, requests, request, statuses };
}

describe("createSaveQueue", () => {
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
});
