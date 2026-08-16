import test from "node:test";
import assert from "node:assert/strict";
import { dedupeJobs, parseLinkedInCards } from "./public-source-poc.mjs";

test("parses a LinkedIn public job card", () => {
  const jobs = parseLinkedInCards(`<li><div data-current-job-id="123"><h3 class="base-search-card__title">Video Editor</h3><h4 class="base-search-card__subtitle"><a>Example Co</a></h4><span class="job-search-card__location">Remote</span><time datetime="2026-08-16"></time></div></li>`);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].sourceId, "123");
  assert.equal(jobs[0].company, "Example Co");
});

test("deduplicates canonical URLs and records all sources", () => {
  const jobs = dedupeJobs([
    { source: "linkedin-public", sourceUrl: "https://example.com/job/1/", title: "Editor" },
    { source: "jobspy:indeed", sourceUrl: "https://example.com/job/1?ref=indeed", title: "Editor" },
  ]);
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs[0].seenOn, ["linkedin-public", "jobspy:indeed"]);
});

test("deduplicates cross-platform reposts by company, title, and location", () => {
  const jobs = dedupeJobs([
    { source: "linkedin-public", sourceUrl: "https://linkedin.example/123", company: "Example", title: "Editor", location: "Remote" },
    { source: "jobspy:indeed", sourceUrl: "https://indeed.example/abc", company: "Example", title: "Editor", location: "Remote" },
  ]);
  assert.equal(jobs.length, 1);
  assert.deepEqual(jobs[0].seenOn, ["linkedin-public", "jobspy:indeed"]);
  assert.deepEqual(jobs[0].discoverySources, ["linkedin-public", "jobspy:indeed"]);
});
