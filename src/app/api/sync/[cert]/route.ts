import { createHash } from "node:crypto";
import { getCertificationMeta } from "@/certifications/registry";
import { EMPTY_PROGRESS, sanitizeProgress } from "@/lib/progress";
import { isSyncKey } from "@/lib/sync-key";
import { mergeProgress } from "@/lib/transfer";
import { getSyncStore } from "@/server/sync-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A full history is about 25 KB; anything far beyond that is not progress. */
const MAX_BODY = 512 * 1024;

const error = (status: number, message: string) => Response.json({ error: message }, { status });

/* PUT /api/sync/:cert
   Authorization: Bearer <sync key>, body: the device's progress.
   Merges it into the stored copy and returns the result, so one request
   is both push and pull. The key itself is never stored, only its hash. */
export async function PUT(req: Request, { params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  if (!getCertificationMeta(cert)) return error(404, "unknown certification");

  const store = getSyncStore();
  if (!store) return error(503, "sync is not configured on this server");

  const key = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!isSyncKey(key)) return error(401, "missing or malformed sync key");

  const raw = await req.text();
  if (raw.length > MAX_BODY) return error(413, "payload too large");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return error(400, "invalid JSON");
  }

  const id = `certprep:v1:${createHash("sha256").update(key).digest("hex")}:${cert}`;
  const stored = await store.get(id);
  const merged = mergeProgress(
    stored ? sanitizeProgress(stored) : EMPTY_PROGRESS,
    sanitizeProgress(body),
  );
  await store.set(id, merged);
  return Response.json(merged, { headers: { "cache-control": "no-store" } });
}
