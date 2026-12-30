import type { Certification } from "@/types";
import { cards } from "./cards";
import { concepts, conceptSnapshot } from "./concepts";
import { costQuestions } from "./questions/cost";
import { performingQuestions } from "./questions/performing";
import { resilientQuestions } from "./questions/resilient";
import { secureQuestions } from "./questions/secure";
import { taskLabels, tasks } from "./tasks";
import { meta } from "./meta";

const certification: Certification = {
  ...meta,
  domains: [
    {
      key: "sec",
      label: "Secure",
      full: "Design Secure Architectures",
      weight: 30,
      tint: "#F2CE8A",
    },
    {
      key: "res",
      label: "Resilient",
      full: "Design Resilient Architectures",
      weight: 26,
      tint: "#E0AE55",
    },
    {
      key: "perf",
      label: "Performing",
      full: "Design High-Performing Architectures",
      weight: 24,
      tint: "#C1893A",
    },
    {
      key: "cost",
      label: "Cost",
      full: "Design Cost-Optimized Architectures",
      weight: 20,
      tint: "#96682A",
    },
  ],
  // practice-only reference: the real exam scales 100-1000 with 720 to pass
  passMark: 72,
  exam: {
    questions: 65,
    minutes: 130,
    mockLengths: [20, 40, 65],
    scoringNote:
      "The real exam uses a scaled score from 100 to 1000 with 720 to pass, so it does not map to your percentage of correct answers",
    facts:
      "65 questions: 50 scored, 15 unscored · scaled score 100-1000, 720 to pass · unanswered counts as incorrect",
  },
  taskLabels,
  tasks,
  questions: [...secureQuestions, ...resilientQuestions, ...performingQuestions, ...costQuestions],
  cards,
  concepts,
  conceptSnapshot,
};

export default certification;
