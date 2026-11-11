import type { Certification, CertificationMeta } from "@/types";
import { meta as saaC03 } from "./saa-c03/meta";

/* The registry is the only place that knows which certifications exist.
   Metadata is imported eagerly (it is tiny); the question bank behind
   `load` is a separate chunk, fetched only when that certification is
   opened. To add a certification, create a folder next to this file and
   add one entry here: see README. */
interface RegistryEntry {
  meta: CertificationMeta;
  load: () => Promise<{ default: Certification }>;
}

const REGISTRY: RegistryEntry[] = [
  { meta: saaC03, load: () => import("./saa-c03") },
];

export const certifications: CertificationMeta[] = REGISTRY.map((e) => e.meta);

export const getCertificationMeta = (id: string): CertificationMeta | undefined =>
  certifications.find((c) => c.id === id);

const cache = new Map<string, Promise<Certification>>();

/** Loads a certification package. The promise is cached, so it is safe to pass to `use()`. */
export function loadCertification(id: string): Promise<Certification> {
  let p = cache.get(id);
  if (!p) {
    const entry = REGISTRY.find((e) => e.meta.id === id);
    p = entry
      ? entry.load().then((m) => m.default)
      : Promise.reject(new Error(`Unknown certification: ${id}`));
    cache.set(id, p);
  }
  return p;
}
