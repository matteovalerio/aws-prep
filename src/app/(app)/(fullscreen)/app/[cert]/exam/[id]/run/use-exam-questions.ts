import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { QuestionUpdate, SessionQuestion, SessionState } from "@/lib/study/session";
import { isConflict, readQuestion, readSession } from "../../../../../../study-api";
import { getSaveQueue } from "./save-queues";

/** The questions of the exam, read one at a time, with the learner's answers. An answer
    shows at once and is saved in the background. `onEnded` says that the exam is over. */
export function useExamQuestions(session: SessionState, onEnded: () => void) {
  const { id } = session;
  const queue = getSaveQueue(id);
  const saveStatus = useSyncExternalStore(queue.subscribe, queue.status, queue.status);
  const [marks, setMarks] = useState(session.questions);
  const [position, setPosition] = useState(() => firstUnanswered(session));
  const [questions, setQuestions] = useState<Partial<Record<number, SessionQuestion>>>({});
  const [failedPosition, setFailedPosition] = useState<number | null>(null);

  // Every visit asks the server, which measures the time spent on each question.
  const load = useCallback(
    (at: number) => {
      const version = queue.savedVersion();
      readQuestion(id, at).then(
        read => {
          const isUpToDate = version !== null && version === queue.savedVersion();
          setQuestions(known => (isUpToDate || !known[at] ? { ...known, [at]: read } : known));
        },
        error => (isConflict(error) ? onEnded() : setFailedPosition(at)),
      );
    },
    [id, queue, onEnded],
  );
  useEffect(() => load(position), [load, position]);

  useEffect(() => {
    if (saveStatus === "closed") onEnded();
    if (saveStatus !== "saving" && saveStatus !== "failed") return;
    const askBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", askBeforeLeaving);
    return () => window.removeEventListener("beforeunload", askBeforeLeaving);
  }, [saveStatus, onEnded]);

  useEffect(() => {
    window.addEventListener("online", queue.flush);
    return () => window.removeEventListener("online", queue.flush);
  }, [queue]);

  const reload = () => {
    setFailedPosition(null);
    load(position);
  };

  const change = (update: QuestionUpdate) => {
    const current = questions[position];
    if (!current) return;
    const changed = { ...current, ...update };
    setQuestions(known => ({ ...known, [position]: changed }));
    setMarks(
      marks.with(position - 1, {
        answered: changed.answer !== null,
        flagged: changed.flagged,
        right: null,
      }),
    );
    queue.save(position, update);
  };

  return {
    marks,
    position,
    question: questions[position],
    loadFailed: failedPosition === position && !questions[position],
    saveStatus,
    goTo(next: number) {
      if (next === position) return reload();
      setFailedPosition(null);
      setPosition(next);
    },
    reload,
    change,
    /** Reads the exam again: it may have changed or ended in another tab or device. */
    async refresh(): Promise<SessionState> {
      const version = queue.savedVersion();
      const state = await readSession(id);
      if (state.status !== "open") onEnded();
      else if (version !== null && version === queue.savedVersion()) {
        setMarks(state.questions);
        load(position);
      }
      return state;
    },
    /** False if some answers could not be saved. */
    saveAll: queue.flush,
  };
}

const firstUnanswered = ({ questions }: SessionState): number =>
  Math.max(
    0,
    questions.findIndex(q => !q.answered),
  ) + 1;
