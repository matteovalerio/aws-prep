import { shuffle } from "@/lib/utils";
import { isMistake, type StudyHistory } from "./history";
import type { SessionRequest } from "./session";

export interface Candidate {
  id: string;
  domain: string;
  task: string | null;
  concepts: string[];
  /** Shown to visitors without an account, so it says little about how ready a learner is. */
  isTrial: boolean;
}

interface DomainWeight {
  key: string;
  weight: number;
}

export const INTRO_LENGTH = 10;
/** Share of its questions to see before a task counts as covered. */
export const COVERED_SHARE = 0.7;
const MIN_COVERAGE_LENGTH = 5;

/** The questions of a new session, in the order to show them. Empty if none fits. */
export function chooseQuestions<Q extends Candidate>(
  request: SessionRequest,
  candidates: Q[],
  domains: DomainWeight[],
  history: StudyHistory,
): Q[] {
  switch (request.kind) {
    case "practice": {
      const { domains: keys, tasks, length } = request;
      const matching = candidates.filter(
        q =>
          (keys.length === 0 || keys.includes(q.domain)) &&
          (tasks.length === 0 || (q.task !== null && tasks.includes(q.task))),
      );
      return shuffle(byPriority(matching, history).slice(0, length));
    }
    case "coverage":
      return chooseForCoverage(
        candidates.filter(q => q.task === request.task),
        history,
      );
    case "concept": {
      const matching = candidates.filter(q => q.concepts.includes(request.concept));
      return shuffle(byPriority(matching, history).slice(0, request.length));
    }
    case "mistakes":
      return shuffle(candidates.filter(q => isMistake(history.get(q.id)))).slice(0, request.length);
    case "intro":
      return chooseByWeight(candidates, domains, INTRO_LENGTH, history);
    case "exam":
      return chooseByWeight(candidates, domains, request.length, history);
  }
}

/** Past mistakes first, then the least seen, then at random. */
function byPriority<Q extends Candidate>(questions: Q[], history: StudyHistory): Q[] {
  const mistakeRank = (q: Q) => (isMistake(history.get(q.id)) ? 0 : 1);
  const timesSeen = (q: Q) => history.get(q.id)?.seen ?? 0;
  return shuffle(questions).sort(
    (a, b) => mistakeRank(a) - mistakeRank(b) || timesSeen(a) - timesSeen(b),
  );
}

/** Questions it takes to call a task covered, if the answers are right. */
export const coverageLength = (questions: number, seen: number): number =>
  Math.max(MIN_COVERAGE_LENGTH, Math.ceil(questions * COVERED_SHARE) - seen);

function chooseForCoverage<Q extends Candidate>(questions: Q[], history: StudyHistory): Q[] {
  const unseen = questions.filter(q => !history.has(q.id));
  const seen = questions.filter(q => history.has(q.id));
  const length = coverageLength(questions.length, seen.length);
  return shuffle([...shuffle(unseen), ...byPriority(seen, history)].slice(0, length));
}

/** Like the real exam. A domain with too few questions makes the session shorter,
    instead of giving its share to the others. */
function chooseByWeight<Q extends Candidate>(
  candidates: Q[],
  domains: DomainWeight[],
  length: number,
  history: StudyHistory,
): Q[] {
  const quotas = splitByWeight(domains, length);
  const chosen = domains.flatMap(({ key }, i) => {
    const inDomain = candidates.filter(q => q.domain === key && !q.isTrial);
    return byPriority(inDomain, history).slice(0, quotas[i]);
  });
  return shuffle(chosen);
}

/** Whole numbers that add up to `total`: what rounding down leaves over goes to the
    domains that lost the largest fractions. */
export function splitByWeight(domains: DomainWeight[], total: number): number[] {
  const totalWeight = domains.reduce((sum, d) => sum + d.weight, 0);
  const exact = domains.map(d => (d.weight * total) / totalWeight);
  const quotas = exact.map(Math.floor);
  const leftOver = total - quotas.reduce((sum, n) => sum + n, 0);

  const byLostFraction = exact
    .map((share, i) => ({ i, lost: share - quotas[i] }))
    .sort((a, b) => b.lost - a.lost);
  for (const { i } of byLostFraction.slice(0, leftOver)) quotas[i] += 1;
  return quotas;
}
