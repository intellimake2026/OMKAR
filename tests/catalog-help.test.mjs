import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { catalogHelp } from "../lib/catalog-help.ts";

const processes = JSON.parse(readFileSync(new URL("../lib/generated/drive-catalog.json", import.meta.url), "utf8"));
const catalog = { processes };

test("answers the Arbor Milling example with the real catalog entry", () => {
  const arbor = processes.find(({ name }) => /arbor milling/i.test(name));
  assert.ok(arbor);
  const reply = catalogHelp("What is Arbor Milling?", catalog);
  assert.equal(reply.links[0].href, "/processes/" + arbor.slug);
  assert.equal(reply.links[0].label, arbor.name);
  assert.match(reply.text, /matching OMKAR profile/i);
});

test("help navigation is local and doesn't imply contributions publish automatically", () => {
  assert.equal(catalogHelp("Browse machines", catalog).links[0].href, "/machines");
  const reply = catalogHelp("How can I contribute?", catalog);
  assert.equal(reply.links[0].href, "/contribute");
  assert.match(reply.text, /review before publishing/);
});

test("unanswered questions do not invent processes or links", () => {
  const reply = catalogHelp("hyperspatial zygoplexing", catalog);
  assert.match(reply.text, /didn’t find/);
  assert.deepEqual(reply.links, [{ label: "Open the Knowledge Explorer", href: "/search" }]);
  const malformed = { processes: [{ slug: "../admin", name: "hyperspatial", summary: "bad" }] };
  assert.deepEqual(catalogHelp("hyperspatial", malformed).links, reply.links);
});

test("reads live catalog context when that data changes", () => {
  const custom = {
    slug: "blue-metal-forming", name: "Blue Metal Forming", family: "Forming", group: "Forming",
    summary: "A documented test profile.", features: [], materials: [],
  };
  assert.equal(catalogHelp("Find blue metal forming", { processes: [custom] }).links[0].detail, custom.summary);
});
