import { z } from "zod";

const areUnique = (values: string[]): boolean => new Set(values).size === values.length;

const options = z
  .array(
    z.strictObject({ id: z.string().min(1), text: z.string().trim().min(1, "must not be empty") }),
  )
  .min(2, "needs at least two options")
  .refine(list => areUnique(list.map(o => o.id)), "duplicate option ids")
  .refine(list => areUnique(list.map(o => o.text)), "duplicate options");

const correct = z.array(z.string()).refine(areUnique, "duplicate correct options");

interface Content {
  options: { id: string; text: string }[];
  pick?: number;
}

/** The content the browser receives. `pick` is missing when only one option is right. */
export interface LearnerChoice {
  options: { id: string; text: string }[];
  pick?: number;
}

/** Ids of `LearnerChoice` options. */
export interface LearnerSolution {
  correct: string[];
}

interface Solution {
  correct: string[];
}

interface Choice {
  content: Content;
  solution: Solution;
}

const correctOptionsExist = ({ content, solution }: Choice): boolean =>
  solution.correct.every(id => content.options.some(o => o.id === id));

const unknownOption = { path: ["solution", "correct"], error: "unknown option" };

const singleChoiceSchema = z
  .object({
    content: z.strictObject({ options }),
    solution: z.strictObject({ correct: correct.length(1, "needs exactly one correct option") }),
  })
  .refine(correctOptionsExist, unknownOption);

const multipleChoiceSchema = z
  .object({
    /** `pick` tells the learner how many options to choose. */
    content: z.strictObject({ options, pick: z.int().min(2) }),
    solution: z.strictObject({ correct }),
  })
  .refine(correctOptionsExist, unknownOption)
  .refine(({ content }) => content.pick < content.options.length, {
    path: ["content", "pick"],
    error: "at least one option must be wrong",
  })
  .refine(({ content, solution }) => solution.correct.length === content.pick, {
    path: ["solution", "correct"],
    error: "must have as many correct options as `pick`",
  });

/** "1" for the option shown first, "2" for the second and so on. */
const learnerId = (order: string[], id: string): string => String(order.indexOf(id) + 1);

const choice = {
  itemIds: ({ options }: Content) => options.map(o => o.id),

  forLearner({ options, pick }: Content, order: string[]): LearnerChoice {
    const textOf = new Map(options.map(o => [o.id, o.text]));
    return {
      pick,
      options: order.map(id => ({ id: learnerId(order, id), text: textOf.get(id)! })),
    };
  },

  /** Fewer options than `pick` are accepted: the answer is wrong, but it is an answer. */
  answerSchema: ({ pick = 1 }: Content, order: string[]) =>
    z
      .array(z.enum(order.map(id => learnerId(order, id))))
      .min(1)
      .max(pick)
      .refine(areUnique)
      .transform(chosen => order.filter(id => chosen.includes(learnerId(order, id)))),

  answerForLearner: (answer: string[], order: string[]) => answer.map(id => learnerId(order, id)),

  solutionForLearner: ({ correct: expected }: Solution, order: string[]): LearnerSolution => ({
    correct: expected.map(id => learnerId(order, id)),
  }),

  solutionTexts: ({ options }: Content, { correct: expected }: Solution) =>
    options.filter(o => expected.includes(o.id)).map(o => o.text),

  /** All or nothing, as in the real exams. */
  grade({ correct: expected }: Solution, answer: string[]) {
    const isRight = answer.length === expected.length && answer.every(id => expected.includes(id));
    return isRight ? 1 : 0;
  },

  chosenItems: (answer: string[]) => answer,
};

export const singleChoice = { schema: singleChoiceSchema, ...choice };
export const multipleChoice = { schema: multipleChoiceSchema, ...choice };
