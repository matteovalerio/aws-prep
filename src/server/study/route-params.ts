import "server-only";
import { z } from "zod";

export const sessionParams = z.object({ id: z.uuid() });

export const questionParams = sessionParams.extend({
  position: z.coerce.number().int().min(1).max(10_000),
});

/** What Next.js passes to the handler of a dynamic route. */
export interface RouteContext {
  params: Promise<unknown>;
}
