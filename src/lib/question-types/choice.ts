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

type Choice = {
  content: { options: { id: string }[] };
  solution: { correct: string[] };
};

const correctOptionsExist = ({ content, solution }: Choice): boolean =>
  solution.correct.every(id => content.options.some(o => o.id === id));

const unknownOption = { path: ["solution", "correct"], error: "unknown option" };

export const singleChoice = z
  .object({
    content: z.strictObject({ options }),
    solution: z.strictObject({ correct: correct.length(1, "needs exactly one correct option") }),
  })
  .refine(correctOptionsExist, unknownOption);

export const multipleChoice = z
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
