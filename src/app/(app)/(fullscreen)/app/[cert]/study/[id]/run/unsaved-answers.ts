/** Answers confirmed but not saved yet. They outlive the page: who leaves it, for example
    with the browser's back button, finds the answer again on return. */
const answers = new Map<string, unknown>();

const key = (sessionId: string, position: number) => `${sessionId}:${position}`;

/** Null if there is none. */
export const findUnsaved = (sessionId: string, position: number): unknown =>
  answers.get(key(sessionId, position)) ?? null;

export const keepUnsaved = (sessionId: string, position: number, answer: unknown) =>
  answers.set(key(sessionId, position), answer);

export const forgetUnsaved = (sessionId: string, position: number) =>
  answers.delete(key(sessionId, position));
