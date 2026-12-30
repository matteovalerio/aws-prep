import { useCallback, useEffect, useState } from "react";
import { isRight } from "@/lib/study/score";
import type { EndAction, SessionQuestion, SessionState } from "@/lib/study/session";
import {
  endSession,
  isConflict,
  isSignedOut,
  readQuestion,
  updateQuestion,
} from "../../../../../../study-api";
import { findUnsaved, forgetUnsaved, keepUnsaved } from "./unsaved-answers";

type Action = "load" | "answer" | "flag" | "end";
/** "earlierAnswer": the question already had another answer, which stays. */
type Problem = Action | "signedOut" | "earlierAnswer";

/** A chosen answer, final only once the server has it. */
interface Draft {
  answer: unknown;
  isComplete: boolean;
  /** Confirmed by the learner, but maybe not saved yet. */
  isConfirmed: boolean;
}

const NO_DRAFT: Draft = { answer: null, isComplete: false, isConfirmed: false };

/** The questions of a practice session, one at a time, each with its correction as soon as
    it is answered. `onEnded` says that the session is over. */
export function usePractice(session: SessionState, onEnded: () => void) {
  const { id } = session;
  const [marks, setMarks] = useState(session.questions);
  const [position, setPosition] = useState(() => firstUnanswered(session));
  const [question, setQuestion] = useState<SessionQuestion | null>(null);
  const [draft, setDraft] = useState(() => {
    const answer = findUnsaved(id, position);
    return answer === null ? NO_DRAFT : { answer, isComplete: true, isConfirmed: true };
  });
  const [busy, setBusy] = useState<Action | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  const show = useCallback((read: SessionQuestion) => {
    setQuestion(read);
    if (!read.outcome) return;
    const { score } = read.outcome;
    setMarks(known =>
      known.with(read.position - 1, {
        answered: true,
        flagged: read.flagged,
        right: score === null ? null : isRight(score),
      }),
    );
  }, []);

  const fail = useCallback(
    (action: Action, error: unknown) => {
      if (isConflict(error)) onEnded();
      else setProblem(isSignedOut(error) ? "signedOut" : action);
    },
    [onEnded],
  );

  const load = useCallback(
    () => readQuestion(id, position).then(show, error => fail("load", error)),
    [id, position, show, fail],
  );
  useEffect(() => {
    load();
  }, [load]);

  const isUnsaved = draft.isConfirmed && question?.outcome === null;
  useEffect(() => {
    if (!isUnsaved) return;
    const askBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", askBeforeLeaving);
    return () => window.removeEventListener("beforeunload", askBeforeLeaving);
  }, [isUnsaved]);

  /** One thing at a time. False if it failed. */
  const run = async (action: Action, work: () => Promise<void>): Promise<boolean> => {
    if (busy) return false;
    setBusy(action);
    setProblem(null);
    try {
      await work();
      return true;
    } catch (error) {
      fail(action, error);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const saveAnswer = async () => {
    try {
      show(await updateQuestion(id, position, { answer: draft.answer }));
    } catch (error) {
      if (!isConflict(error)) throw error;
      // It has another answer, from another tab or from a try that seemed to fail. If instead
      // the session has ended, this fails with a conflict too.
      show(await readQuestion(id, position));
      setProblem("earlierAnswer");
    }
    forgetUnsaved(id, position);
  };

  const confirm = async () => {
    if (busy || !draft.isComplete || question?.outcome) return;
    setDraft({ ...draft, isConfirmed: true });
    keepUnsaved(id, position, draft.answer);
    await run("answer", saveAnswer);
  };

  return {
    marks,
    position,
    question,
    draft,
    isUnsaved,
    busy,
    /** An answer still to save matters more than anything else that failed since. */
    problem: isUnsaved && busy !== "answer" && problem !== "signedOut" ? "answer" : problem,
    choose(answer: unknown, isComplete: boolean) {
      if (busy === "answer") return;
      setDraft({ answer, isComplete, isConfirmed: false });
      forgetUnsaved(id, position);
      setProblem(null);
    },
    confirm,
    toggleFlag: () =>
      run("flag", async () => {
        if (!question) return;
        const { flagged } = await updateQuestion(id, position, { flagged: !question.flagged });
        setQuestion({ ...question, flagged });
      }),
    goOn() {
      if (busy) return;
      setQuestion(null);
      setDraft(NO_DRAFT);
      setProblem(null);
      setPosition(position + 1);
    },
    reload() {
      setProblem(null);
      load();
    },
    /** First saves an answer the connection had stopped. False if something failed. */
    async end(action: EndAction): Promise<boolean> {
      if (isUnsaved && !(await run("answer", saveAnswer))) return false;
      return run("end", async () => {
        await endSession(id, action);
      });
    },
  };
}

/** The last one when all have an answer: only its correction is left to read. */
const firstUnanswered = ({ questions }: SessionState): number => {
  const index = questions.findIndex(q => !q.answered);
  return index === -1 ? questions.length : index + 1;
};
