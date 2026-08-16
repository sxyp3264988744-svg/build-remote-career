import test from "node:test";
import assert from "node:assert/strict";
import { SOURCE_CATALOG, listJobSources } from "./source-catalog.mjs";
import { JOBSPY_SOURCES } from "./public-source-poc.mjs";

test("catalog includes every promised source family", () => {
  const names = new Set(SOURCE_CATALOG.map((source) => source.name));
  for (const expected of ["LinkedIn", "Glassdoor", "Remote OK", "We Work Remotely", "SmartRecruiters",
    "Workday", "Handshake", "Upwork", "Behance", "Internshala"]) assert.equal(names.has(expected), true, expected);
  assert.ok(SOURCE_CATALOG.length >= 40);
});

test("all JobSpy boards are exposed as automated public sources", () => {
  assert.deepEqual(JOBSPY_SOURCES, ["linkedin", "indeed", "glassdoor", "zip_recruiter", "google", "bayt", "bdjobs"]);
  assert.equal(listJobSources({ mode: "automated_public", category: "general" }).length, 7);
});

test("login-gated platforms are public-surface-only and never require Chrome authentication", () => {
  const limited = listJobSources({ category: "limited_public_platform" });
  assert.ok(limited.length >= 8);
  assert.ok(limited.every((source) => source.mode === "public_surface_only"));
  assert.equal(SOURCE_CATALOG.some((source) => source.mode === "authenticated_chrome"), false);
});
