import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { getQuestionType } from "@/lib/question-types";
import { srsNext } from "@/lib/srs";
import {
  type CardContent,
  type CardId,
  type CardRating,
  type CardReview,
  type CardsToStudy,
  chooseCards,
  countDue,
  type DeckCard,
  isSameCard,
  nextDueAt,
  type StudyCard,
} from "@/lib/study/flashcards";
import type { StudyHistory } from "@/lib/study/history";
import { ApiError } from "../api";
import { flashcard, flashcardReview, question, questionVersion } from "../db/schema";
import type { Database } from "../db/types";
import { readHistory } from "./history";
import { findCertification, readQuestionsBeingAsked, submitExpiredExams } from "./sessions";

export async function getCardsToStudy(
  db: Database,
  userId: string,
  certificationId: string,
  ahead: boolean,
  now = new Date(),
): Promise<CardsToStudy> {
  await submitExpiredExams(db, userId, now);
  const { id } = await findCertification(db, certificationId);
  const deck = await readDeck(db, userId, id, await readHistory(db, userId, id));
  return {
    due: countDue(deck, now),
    total: deck.length,
    nextDueAt: nextDueAt(deck, now),
    cards: await readCards(db, id, chooseCards(deck, ahead, now)),
  };
}

export async function rateCard(
  db: Database,
  userId: string,
  { certificationId, card, rating, reps: repsSeen }: CardRating,
  now = new Date(),
): Promise<CardReview> {
  return db.transaction(async tx => {
    await submitExpiredExams(tx, userId, now);
    const { id } = await findCertification(tx, certificationId);
    const deck = await readDeck(tx, userId, id, await readHistory(tx, userId, id));
    if (!deck.some(c => isSameCard(c, card))) {
      throw new ApiError("not_found");
    }

    const review = await lockReview(tx, userId, id, card, now);
    if (repsSeen !== undefined && review.reps > repsSeen) return review;

    const { box, dueAt, reps, lapses } = review;
    const current = { box, due: dueAt.getTime(), reps, lapses };
    const { due, ...next } = srsNext(current, rating, now.getTime());
    const [saved] = await tx
      .update(flashcardReview)
      .set({ ...next, dueAt: new Date(due), reviewedAt: now })
      .where(reviewOf(userId, id, card))
      .returning();
    return toReview(saved);
  });
}

/** The cards of the certification, then one for each published question the learner has
    ever got wrong. Those of the open session are left out: they would give the answer. */
export async function readDeck(
  db: Database,
  userId: string,
  certificationId: string,
  history: StudyHistory,
): Promise<DeckCard[]> {
  const flashcards = await db
    .select({ id: flashcard.id })
    .from(flashcard)
    .where(eq(flashcard.certificationId, certificationId));
  const questions = await db
    .select({ id: questionVersion.questionId })
    .from(questionVersion)
    .where(
      and(
        eq(questionVersion.certificationId, certificationId),
        eq(questionVersion.status, "published"),
      ),
    );
  const beingAsked = await readQuestionsBeingAsked(db, userId, certificationId);
  const reviews = await db
    .select()
    .from(flashcardReview)
    .where(
      and(eq(flashcardReview.userId, userId), eq(flashcardReview.certificationId, certificationId)),
    );
  const ofFlashcard = new Map(reviews.map(r => [r.flashcardId, toReview(r)]));
  const ofQuestion = new Map(reviews.map(r => [r.questionId, toReview(r)]));

  return [
    ...flashcards.map(({ id }) => ({
      source: "flashcard" as const,
      id,
      review: ofFlashcard.get(id) ?? null,
    })),
    ...questions
      .filter(({ id }) => (history.get(id)?.lapses ?? 0) > 0 && !beingAsked.has(id))
      .map(({ id }) => ({
        source: "question" as const,
        id,
        review: ofQuestion.get(id) ?? null,
      })),
  ];
}

const toReview = (row: typeof flashcardReview.$inferSelect): CardReview => ({
  box: row.box,
  dueAt: row.dueAt,
  reps: row.reps,
  lapses: row.lapses,
  reviewedAt: row.reviewedAt,
});

/** Makes other ratings of the same card wait for this transaction, even the first one. */
async function lockReview(
  tx: Database,
  userId: string,
  certificationId: string,
  card: CardId,
  now: Date,
): Promise<CardReview> {
  const cardColumn = card.source === "flashcard" ? "flashcardId" : "questionId";
  await tx
    .insert(flashcardReview)
    .values({
      userId,
      certificationId,
      [cardColumn]: card.id,
      box: 0,
      dueAt: now,
      reps: 0,
      lapses: 0,
      reviewedAt: now,
    })
    .onConflictDoNothing();
  const [review] = await tx
    .select()
    .from(flashcardReview)
    .where(reviewOf(userId, certificationId, card))
    .for("update");
  return toReview(review);
}

const reviewOf = (userId: string, certificationId: string, { source, id }: CardId) =>
  and(
    eq(flashcardReview.userId, userId),
    eq(flashcardReview.certificationId, certificationId),
    eq(source === "flashcard" ? flashcardReview.flashcardId : flashcardReview.questionId, id),
  );

/** Adds the texts, keeping the order. */
async function readCards(
  db: Database,
  certificationId: string,
  chosen: DeckCard[],
): Promise<StudyCard[]> {
  const idsFrom = (source: CardId["source"]) =>
    chosen.filter(card => card.source === source).map(card => card.id);
  const contents = [
    ...(await readFlashcards(db, certificationId, idsFrom("flashcard"))),
    ...(await readQuestionCards(db, certificationId, idsFrom("question"))),
  ];
  // A question withdrawn since the deck was read has no text left to show.
  return chosen.flatMap(card => {
    const content = contents.find(c => isSameCard(c, card));
    return content ? [{ ...content, review: card.review }] : [];
  });
}

async function readFlashcards(
  db: Database,
  certificationId: string,
  ids: string[],
): Promise<CardContent[]> {
  const rows = await db
    .select({
      id: flashcard.id,
      category: flashcard.category,
      front: flashcard.front,
      back: flashcard.back,
    })
    .from(flashcard)
    .where(and(eq(flashcard.certificationId, certificationId), inArray(flashcard.id, ids)));
  return rows.map(row => ({ source: "flashcard", ...row }));
}

async function readQuestionCards(
  db: Database,
  certificationId: string,
  ids: string[],
): Promise<CardContent[]> {
  const rows = await db
    .select({
      id: question.id,
      domain: question.domainKey,
      type: questionVersion.type,
      prompt: questionVersion.prompt,
      content: questionVersion.content,
      solution: questionVersion.solution,
      takeaway: questionVersion.takeaway,
      explanation: questionVersion.explanation,
    })
    .from(question)
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, question.certificationId),
        eq(questionVersion.questionId, question.id),
        eq(questionVersion.status, "published"),
      ),
    )
    .where(and(eq(question.certificationId, certificationId), inArray(question.id, ids)));
  return rows.map(({ type, content, solution, ...row }) => ({
    source: "question",
    ...row,
    solution: getQuestionType(type).solutionTexts(content, solution),
  }));
}
