import { useCallback, useEffect, useState } from "react";
import type { QuestionUpdate, SessionQuestion, SessionState } from "@/lib/study/session";
import { createSaveQueue, type SaveStatus } from "@/lib/study/save-queue";
import { isConflict, readQuestion, updateQuestion } from "../../../../../../study-api";

/** The questions of the exam, read one at a time, with the learner's answers. An answer
    shows at once and is saved in the background. `onEnded` says that the exam is over. */
export function useExamQuestions(session: SessionState, onEnded: () => void) {
  const { id } = session;
  const [marks, setMarks] = useState(session.questions);
  const [position, setPosition] = useState(() => firstUnanswered(session));
  const [questions, setQuestions] = useState<Partial<Record<number, SessionQuestion>>>({});
  const [failedPosition, setFailedPosition] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");

  const [queue] = useState(() =>
    createSaveQueue(async (at, change) => {
      try {
        await updateQuestion(id, at, change);
      } catch (error) {
        if (!isConflict(error)) throw error;
        onEnded();
      }
    }, setSaveStatus),
  );

  // Every visit asks the server, which measures the time spent on each question.
  const load = useCallback(
    (at: number) => {
      readQuestion(id, at).then(
        // The copy already here may have an answer still to be saved.
        read => setQuestions(known => ({ [at]: read, ...known })),
        error => (isConflict(error) ? onEnded() : setFailedPosition(at)),
      );
    },
    [id, onEnded],
  );
  useEffect(() => load(position), [load, position]);

  useEffect(() => {
    const retry = () => void queue.flush();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [queue]);

  const change = (update: QuestionUpdate) => {
    const current = questions[position];
    if (!current) return;
    const changed = { ...current, ...update };
    setQuestions(known => ({ ...known, [position]: changed }));
    setMarks(
      marks.with(position - 1, { answered: changed.answer !== null, flagged: changed.flagged }),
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
      setFailedPosition(null);
      setPosition(next);
    },
    reload() {
      setFailedPosition(null);
      load(position);
    },
    change,
    /** False if some answers could not be saved. */
    saveAll: queue.flush,
  };
}

const firstUnanswered = ({ questions }: SessionState): number =>
  Math.max(
    0,
    questions.findIndex(q => !q.answered),
  ) + 1;
