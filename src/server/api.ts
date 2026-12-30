import "server-only";
import type { ZodType } from "zod";

/* The error format every endpoint shares: see "API" in docs/architettura.md. */

const STATUS = {
  invalid_input: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  rate_limited: 429,
  internal_error: 500,
} as const;

const MAX_BODY_BYTES = 16 * 1024;
const NO_STORE = { "cache-control": "no-store" };

export type ApiErrorCode = keyof typeof STATUS;

export interface ApiIssue {
  path: string;
  code: string;
}

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly issues?: ApiIssue[],
  ) {
    super(code);
  }
}

export function errorResponse({ code, issues }: Pick<ApiError, "code" | "issues">): Response {
  return Response.json({ error: code, issues }, { status: STATUS[code], headers: NO_STORE });
}

/** Turns what the handler returns, or the `ApiError` it throws, into a JSON response. */
export function apiRoute<Args extends unknown[]>(
  handler: (request: Request, ...args: Args) => Promise<unknown>,
) {
  return async (request: Request, ...args: Args): Promise<Response> => {
    try {
      return Response.json(await handler(request, ...args), { headers: NO_STORE });
    } catch (error) {
      if (error instanceof ApiError) return errorResponse(error);
      console.error(error);
      return errorResponse({ code: "internal_error" });
    }
  };
}

export async function readBody(request: Request): Promise<string> {
  const body = await request.text();
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new ApiError("payload_too_large");
  return body;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError("invalid_input", [{ path: "", code: "invalid_json" }]);
  }
}

export async function readJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  return parseInput(parseJson(await readBody(request)), schema);
}

/** Checks the query string of the request. */
export const readQuery = <T>(request: Request, schema: ZodType<T>): T =>
  parseInput(Object.fromEntries(new URL(request.url).searchParams), schema);

export function parseInput<T>(input: unknown, schema: ZodType<T>): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issues = result.error.issues.map(({ path, code }) => ({ path: path.join("."), code }));
  throw new ApiError("invalid_input", issues);
}
