import test from "node:test";
import assert from "node:assert/strict";
import { findClosureSignals, findUrlRejection, parseAtsUrl, stripHtml } from "./job-verification-core.mjs";

test("parses Lever URLs", () => {
  assert.deepEqual(
    parseAtsUrl("https://jobs.lever.co/example/1234"),
    { provider: "lever", board: "example", jobId: "1234", region: "global" }
  );
});

test("parses Greenhouse URLs", () => {
  assert.deepEqual(
    parseAtsUrl("https://job-boards.greenhouse.io/example/jobs/9876"),
    { provider: "greenhouse", board: "example", jobId: "9876", region: "global" }
  );
});

test("parses Ashby URLs", () => {
  assert.deepEqual(
    parseAtsUrl("https://jobs.ashbyhq.com/example/abcd"),
    { provider: "ashby", board: "example", jobId: "abcd", region: "global" }
  );
});

test("parses SmartRecruiters URLs", () => {
  assert.deepEqual(parseAtsUrl("https://careers.smartrecruiters.com/example/12345-editor"),
    { provider: "smartrecruiters", board: "example", jobId: "12345", region: "global" });
});

test("parses current SmartRecruiters jobs URLs", () => {
  assert.deepEqual(parseAtsUrl("https://jobs.smartrecruiters.com/example/12345-editor"),
    { provider: "smartrecruiters", board: "example", jobId: "12345", region: "global" });
});

test("parses Recruitee URLs", () => {
  assert.deepEqual(parseAtsUrl("https://example.recruitee.com/o/video-editor"),
    { provider: "recruitee", board: "example", jobId: "video-editor", region: "global" });
});

test("parses Workable employer URLs", () => {
  assert.deepEqual(parseAtsUrl("https://apply.workable.com/example/j/ABC123/"),
    { provider: "workable", board: "example", jobId: "ABC123", region: "global" });
});

test("detects closure messages after stripping HTML", () => {
  assert.deepEqual(findClosureSignals("<h1>This job is no longer available</h1>"), ["no longer available"]);
});

test("does not mark a normal application page closed", () => {
  assert.deepEqual(findClosureSignals("<h1>Video Editor</h1><button>Apply</button>"), []);
});

test("strips basic HTML", () => {
  assert.equal(stripHtml("<p>Video &amp; Content</p>"), "Video & Content");
});

test("rejects expired LinkedIn redirects", () => {
  assert.equal(findUrlRejection("https://linkedin.com/jobs/view/123", "https://linkedin.com/jobs/search?expired_jd_redirect=123"), "expired_jd_redirect");
});

test("rejects role URLs redirected to generic search", () => {
  assert.equal(findUrlRejection("https://example.com/jobs/123", "https://example.com/jobs"), "redirected_to_generic_page");
});
