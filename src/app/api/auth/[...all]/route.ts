import { ApiError, errorResponse, readBody } from "@/server/api";
import { getAuth } from "@/server/auth/auth";

/* Better Auth's own endpoints, with its own error format. */

export const GET = (request: Request) => getAuth().handler(request);

export async function POST(request: Request): Promise<Response> {
  try {
    // Better Auth sets no limit on the fields it saves, such as the user's name.
    await readBody(request.clone());
    return await getAuth().handler(request);
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    throw error;
  }
}
