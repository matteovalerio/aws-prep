/* Writes a certification of `src/certifications` as JSON: see docs/formato-certificazione.md. */
import { writeFile } from "node:fs/promises";
import { loadCertification } from "@/certifications/registry";
import { toCertificationFile } from "@/lib/certification-file/from-package";

async function main(): Promise<void> {
  const [id, path] = process.argv.slice(2);
  if (!id || !path) {
    throw new Error("Usage: npm run content:export -- <certification id> <file.json>");
  }

  const file = toCertificationFile(await loadCertification(id));
  await writeFile(path, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`${file.questions.length} questions written to ${path}`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
