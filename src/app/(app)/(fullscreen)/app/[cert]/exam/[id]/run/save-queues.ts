import { SaveQueue } from "@/lib/study/save-queue";
import { isConflict, updateQuestion } from "../../../../../../study-api";

/** By session id. They outlive the page: who leaves the exam before everything is saved,
    for example with the browser's back button, finds the answers again on return. */
const queues = new Map<string, SaveQueue>();

export function getSaveQueue(sessionId: string): SaveQueue {
  const existing = queues.get(sessionId);
  if (existing) return existing;

  const queue = new SaveQueue(async (position, change) => {
    try {
      await updateQuestion(sessionId, position, change);
      return true;
    } catch (error) {
      if (isConflict(error)) return false;
      throw error;
    }
  });
  queues.set(sessionId, queue);
  return queue;
}
