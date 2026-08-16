import { writeFile } from "node:fs/promises";
import { discoverRemoteBoardJobs, listAtsJobs, verifyAtsJobUrl } from "./job-verification-core.mjs";

const remoteBoards = ["remotive", "remoteok", "himalayas", "4dayweek"];
const atsBoards = [
  { provider: "lever", board: "conversica" },
  { provider: "greenhouse", board: "semafor" },
  { provider: "ashby", board: "OpenAI" },
  { provider: "smartrecruiters", board: "smartrecruiters" },
  { provider: "recruitee", board: "transperfect" },
  { provider: "workable", board: "scalesource-1" },
];

async function checkRemote(source) {
  try {
    const jobs = await discoverRemoteBoardJobs({ source, limit: 5 });
    return { source, status: "success", count: jobs.length, sample: jobs[0] || null };
  } catch (error) {
    return { source, status: "blocked_or_error", count: 0, error: error.message };
  }
}

async function checkAts(entry) {
  try {
    const jobs = await listAtsJobs({ ...entry, limit: 5 });
    if (!jobs.length) return { ...entry, status: "empty", count: 0 };
    const verification = await verifyAtsJobUrl(jobs[0].detailUrl);
    const strictExclusionPassed = !verification.verified && ["published_but_url_check_failed", "canonical_identity_mismatch", "not_in_current_published_list"].includes(verification.status);
    return { ...entry, status: verification.verified ? "verified_live" : (strictExclusionPassed ? "correctly_excluded" : "verification_failed"),
      count: jobs.length, sample: jobs[0], verification };
  } catch (error) {
    return { ...entry, status: "blocked_or_error", count: 0, error: error.message };
  }
}

const report = {
  checkedAt: new Date().toISOString(),
  remoteBoards: await Promise.all(remoteBoards.map(checkRemote)),
  atsBoards: await Promise.all(atsBoards.map(checkAts)),
};
report.passed = report.remoteBoards.every((item) => item.status === "success")
  && report.atsBoards.every((item) => ["verified_live", "correctly_excluded"].includes(item.status));
await writeFile(process.argv[2] || "source-acceptance-report.json", `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ passed: report.passed,
  remoteBoards: report.remoteBoards.map(({ source, status, count }) => ({ source, status, count })),
  atsBoards: report.atsBoards.map(({ provider, status, count, error }) => ({ provider, status, count, error })) }, null, 2));
process.exitCode = report.passed ? 0 : 1;
