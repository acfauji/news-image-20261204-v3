import { createHash } from "node:crypto";
import { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function hash(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function main(): void {
  const source = join(dirname(import.meta.filename), "entry.png");
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "./out");

  if (!existsSync(source)) fail(`entry.png is missing: ${source}`);
  if (!lstatSync(source).isFile()) fail(`entry.png is not a regular file: ${source}`);

  const data = readFileSync(source);
  if (data.length < PNG_SIGNATURE.length || !data.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    fail(`entry.png does not start with the PNG signature: ${source}`);
  }
  if (data.length > 1048576) fail(`entry.png is larger than 1 MiB: ${data.length} bytes`);

  mkdirSync(outputDir, { recursive: true });
  const destination = join(outputDir, "entry.png");
  copyFileSync(source, destination);

  const copied = readFileSync(destination);
  if (copied.length !== data.length) {
    fail(`copied file size differs: ${copied.length} != ${data.length}`);
  }
  if (hash(copied) !== hash(data)) fail("copied file sha256 differs from source");

  console.log(`Copied ${source} to ${destination}`);
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
