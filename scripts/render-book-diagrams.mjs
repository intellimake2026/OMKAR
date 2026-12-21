import { mkdir, rename, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";

const require = createRequire(import.meta.url);
// Next already installs Sharp; use the same package rather than add a second renderer.
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const directory = resolve(process.argv[2] ?? "public/process-diagrams");
const input = [];
for await (const chunk of process.stdin) input.push(chunk);
const jobs = JSON.parse(Buffer.concat(input).toString("utf8"));
if (!Array.isArray(jobs)) throw new Error("Expected an array of validated rendering jobs");
await mkdir(directory, { recursive: true });
for (const { slug, svg } of jobs) {
  if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || typeof svg !== "string") {
    throw new Error("Invalid diagram rendering job");
  }
  const destination = join(directory, slug + ".jpeg");
  const temporary = destination + ".tmp-" + process.pid;
  try {
    await sharp(Buffer.from(svg))
      .flatten({ background: "#ffffff" })
      .withMetadata({ density: 300 })
      .jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toFile(temporary);
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
}
