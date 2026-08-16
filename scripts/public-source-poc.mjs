import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { parseAtsUrl, verifyAtsJobUrl } from "./job-verification-core.mjs";

const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/138 Safari/537.36";

function decode(value = "") {
  return String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function capture(block, pattern) {
  return decode(block.match(pattern)?.[1] || "");
}

export function parseLinkedInCards(html) {
  const blocks = String(html).split(/(?=<li\b)/i);
  const jobs = [];
  for (const block of blocks) {
    const id = block.match(/(?:currentJobId|current-job-id|jobs\/view\/)[=\"'/:\s]*(\d+)/i)?.[1];
    const title = capture(block, /base-search-card__title[^>]*>([\s\S]*?)<\//i);
    if (!id || !title) continue;
    jobs.push({
      source: "linkedin-public",
      sourceId: id,
      title,
      company: capture(block, /base-search-card__subtitle[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)
        || capture(block, /base-search-card__subtitle[^>]*>([\s\S]*?)<\//i),
      location: capture(block, /job-search-card__location[^>]*>([\s\S]*?)<\//i),
      datePosted: block.match(/datetime=["']([^"']+)/i)?.[1] || "",
      sourceUrl: `https://www.linkedin.com/jobs/view/${id}/`,
      directUrl: "",
      description: "",
      isRemote: /remote/i.test(block),
    });
  }
  return jobs;
}

export function dedupeJobs(jobs) {
  const unique = [];
  const byUrl = new Map();
  const byContent = new Map();
  for (const job of jobs) {
    const urlKey = (job.directUrl || job.sourceUrl || "").replace(/[?#].*$/, "").replace(/\/$/, "").toLowerCase();
    const contentKey = [job.company, job.title, job.location].map((part) => String(part || "").trim().toLowerCase()).join("|");
    const contentUsable = Boolean(job.company && job.title);
    const existing = (urlKey && byUrl.get(urlKey)) || (contentUsable && byContent.get(contentKey));
    if (existing) {
      existing.seenOn = [...new Set([...existing.seenOn, job.source])];
      existing.discoverySources = [...new Set([...(existing.discoverySources || existing.seenOn), job.source])];
      if (!existing.directUrl && job.directUrl) existing.directUrl = job.directUrl;
      const canonicalUrl = job.directUrl || existing.directUrl;
      if (canonicalUrl && parseAtsUrl(canonicalUrl)) {
        existing.originalPublishingSource = parseAtsUrl(canonicalUrl).provider;
        existing.finalApplicationUrl = canonicalUrl;
      }
      continue;
    }
    if (!urlKey && !contentUsable) continue;
    const canonicalUrl = job.directUrl || "";
    const ats = canonicalUrl ? parseAtsUrl(canonicalUrl) : null;
    const entry = { ...job, seenOn: [job.source], discoverySources: [job.source],
      originalPublishingSource: ats?.provider || null,
      finalApplicationUrl: canonicalUrl || null };
    unique.push(entry);
    if (urlKey) byUrl.set(urlKey, entry);
    if (contentUsable) byContent.set(contentKey, entry);
  }
  return unique;
}

async function fetchLinkedIn({ query, location, limit }) {
  const url = new URL("https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search");
  url.searchParams.set("keywords", query);
  url.searchParams.set("location", location);
  url.searchParams.set("f_TPR", "r604800");
  url.searchParams.set("start", "0");
  const response = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "text/html" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`LinkedIn public endpoint returned HTTP ${response.status}`);
  return parseLinkedInCards(await response.text()).slice(0, limit);
}

function fetchJobSpy({ python, source, query, location, limit }) {
  const child = spawnSync(python, [
    new URL("./jobspy-poc.py", import.meta.url).pathname,
    "--source", source,
    "--query", query,
    "--location", location,
    "--limit", String(limit),
  ], { encoding: "utf8", maxBuffer: 20_000_000 });
  if (child.error) throw child.error;
  let parsed;
  try {
    parsed = JSON.parse(child.stdout || "{}");
  } catch {
    throw new Error(`JobSpy ${source} returned invalid JSON: ${(child.stderr || child.stdout || "").slice(0, 1000)}`);
  }
  const loggedError = String(child.stderr || "").split("\n").filter((line) => /\bERROR\b|Traceback|Exception/i.test(line)).join(" | ");
  if ((!parsed.jobs || parsed.jobs.length === 0) && loggedError) {
    return { ...parsed, ok: false, error: loggedError.slice(0, 2000) };
  }
  if (child.status !== 0 && !parsed.error) parsed.error = String(child.stderr || `exit ${child.status}`).slice(0, 2000);
  return parsed;
}

export const JOBSPY_SOURCES = ["linkedin", "indeed", "glassdoor", "zip_recruiter", "google", "bayt", "bdjobs"];

export async function discoverPublicSources({ query = "remote video editor", location = "United States", limit = 25, python = "python3", sources = JOBSPY_SOURCES } = {}) {
  limit = Math.max(1, Math.min(Number(limit) || 25, 50));
  sources = [...new Set((Array.isArray(sources) ? sources : JOBSPY_SOURCES).filter((source) => JOBSPY_SOURCES.includes(source)))];
  const report = {
    sourceMode: "live_public_search",
    query,
    location,
    checkedAt: new Date().toISOString(),
    sources: {},
    jobs: [],
    verification: [],
  };

  const collected = [];
  let linkedin = [];
  if (sources.includes("linkedin")) try {
    linkedin = await fetchLinkedIn({ query, location, limit });
    report.sources.linkedinPublic = { status: linkedin.length ? "success" : "empty", mode: "direct_guest_endpoint", count: linkedin.length };
  } catch (error) {
    const directError = error.message;
    try {
      const fallback = fetchJobSpy({ python, source: "linkedin", query, location, limit });
      linkedin = fallback.jobs || [];
      report.sources.linkedinPublic = {
        status: fallback.ok ? (linkedin.length ? "success" : "empty") : "blocked_or_error",
        mode: "jobspy_public_fallback",
        count: linkedin.length,
        directEndpointError: directError,
        ...(fallback.error ? { error: fallback.error } : {}),
      };
    } catch (fallbackError) {
      report.sources.linkedinPublic = {
        status: "blocked_or_error",
        mode: "direct_and_fallback_failed",
        count: 0,
        directEndpointError: directError,
        error: fallbackError.message,
      };
    }
  }
  if (sources.includes("linkedin")) collected.push(...linkedin);

  for (const source of sources.filter((item) => item !== "linkedin")) {
    let jobs = [];
    try {
      const result = fetchJobSpy({ python, source, query, location, limit });
      jobs = result.jobs || [];
      report.sources[`jobspy:${source}`] = {
        status: result.ok ? (jobs.length ? "success" : "empty") : "blocked_or_error",
        count: jobs.length,
        ...(result.error ? { error: result.error } : {}),
      };
    } catch (error) {
      report.sources[`jobspy:${source}`] = { status: "blocked_or_error", count: 0, error: error.message };
    }
    collected.push(...jobs);
  }

  report.rawCount = collected.length;
  report.jobs = dedupeJobs(collected);
  report.deduplicatedCount = report.jobs.length;
  report.duplicatesRemoved = report.rawCount - report.deduplicatedCount;

  const atsCandidates = report.jobs
    .map((job) => ({ job, url: job.directUrl || job.sourceUrl }))
    .filter(({ url }) => parseAtsUrl(url))
    .slice(0, 5);
  for (const candidate of atsCandidates) {
    report.verification.push({
      title: candidate.job.title,
      company: candidate.job.company,
      discoveredFrom: candidate.job.source,
      result: await verifyAtsJobUrl(candidate.url, {
        title: candidate.job.title,
        company: candidate.job.company,
        location: candidate.job.location,
        discoverySources: candidate.job.discoverySources,
      }),
    });
  }
  report.verificationSummary = {
    officialAtsCandidates: atsCandidates.length,
    verifiedLive: report.verification.filter((item) => item.result.verified).length,
  };
  report.summary = {
    successfulSources: Object.values(report.sources).filter((source) => source.status === "success").length,
    emptySources: Object.values(report.sources).filter((source) => source.status === "empty").length,
    failedSources: Object.values(report.sources).filter((source) => source.status === "blocked_or_error").length,
  };
  for (const [source, status] of Object.entries(report.sources)) {
    const sourceAliases = source === "linkedinPublic" ? ["linkedin-public", "jobspy:linkedin"] : [source];
    const belongsToSource = (item) => sourceAliases.some((alias) => item.result.discoverySources?.includes(alias));
    status.accessMode = "public";
    status.discovered = status.count;
    status.openedAndChecked = report.verification.filter((item) => belongsToSource(item)).length;
    status.verified = report.verification.filter((item) => item.result.verified && belongsToSource(item)).length;
    status.excluded = Math.max(0, status.discovered - status.verified);
    status.primaryExclusionReasons = status.status === "blocked_or_error" ? [status.error || "technical access failure"]
      : status.status === "empty" ? ["confirmed empty response for this query"]
        : status.excluded ? ["duplicate, mismatch, eligibility unknown, or canonical verification not completed"] : [];
  }
  report.passed = report.summary.successfulSources > 0 && report.deduplicatedCount > 0;

  return report;
}

async function run() {
  const args = Object.fromEntries(process.argv.slice(2).map((item) => {
    const [key, ...rest] = item.replace(/^--/, "").split("=");
    return [key, rest.join("=") || true];
  }));
  const report = await discoverPublicSources({
    query: String(args.query || "remote video editor"),
    location: String(args.location || "United States"),
    limit: Number(args.limit) || 25,
    python: String(args.python || "python3"),
  });
  const output = String(args.output || "public-source-poc-report.json");
  await writeFile(output, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ output, passed: report.passed, sources: report.sources, rawCount: report.rawCount,
    deduplicatedCount: report.deduplicatedCount, verificationSummary: report.verificationSummary }, null, 2));
  process.exitCode = report.passed ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) run();
