const CLOSED_PHRASES = [
  "no longer available",
  "not available",
  "job unavailable",
  "position has been filled",
  "role has been filled",
  "posting has been removed",
  "applications are closed",
  "no longer accepting applications",
  "application period has ended",
  "job has expired",
  "posting has expired",
  "job is closed",
  "position is closed",
  "job not found"
];

const USER_AGENT = "BuildRemoteCareer/0.1 (+local-open-source-job-verification)";

export function findUrlRejection(requestedUrl, finalUrl = requestedUrl) {
  let requested;
  let final;
  try {
    requested = new URL(requestedUrl);
    final = new URL(finalUrl);
  } catch {
    return "invalid_url";
  }
  const combined = `${requested.href} ${final.href}`.toLowerCase();
  if (combined.includes("expired_jd_redirect")) return "expired_jd_redirect";
  const path = final.pathname.replace(/\/+$/, "") || "/";
  const genericPaths = ["/", "/jobs", "/jobs/search", "/careers", "/search", "/job-search"];
  const redirected = requested.href !== final.href;
  if (redirected && genericPaths.includes(path.toLowerCase())) return "redirected_to_generic_page";
  if (/linkedin\.(com|cn)$/.test(final.hostname) && /^\/jobs\/?(search)?\/?$/i.test(final.pathname)) {
    return "generic_search_page";
  }
  return null;
}

export function stripHtml(value = "") {
  return String(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function findClosureSignals(text = "") {
  const haystack = stripHtml(text).toLowerCase();
  return CLOSED_PHRASES.filter((phrase) => haystack.includes(phrase));
}

export function parseAtsUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  const parts = url.pathname.split("/").filter(Boolean);
  const host = url.hostname.toLowerCase();

  if ((host === "jobs.lever.co" || host === "jobs.eu.lever.co") && parts.length >= 2) {
    return {
      provider: "lever",
      board: parts[0],
      jobId: parts[1],
      region: host === "jobs.eu.lever.co" ? "eu" : "global"
    };
  }

  if ((host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io") && parts.length >= 3) {
    const jobsIndex = parts.indexOf("jobs");
    if (jobsIndex > 0 && parts[jobsIndex + 1]) {
      return {
        provider: "greenhouse",
        board: parts[jobsIndex - 1],
        jobId: parts[jobsIndex + 1],
        region: "global"
      };
    }
  }

  if (host === "jobs.ashbyhq.com" && parts.length >= 2) {
    return {
      provider: "ashby",
      board: parts[0],
      jobId: parts[1],
      region: "global"
    };
  }

  if ((host === "careers.smartrecruiters.com" || host === "jobs.smartrecruiters.com") && parts.length >= 2) {
    return { provider: "smartrecruiters", board: parts[0], jobId: parts[1].split("-")[0], region: "global" };
  }

  if (host.endsWith(".recruitee.com") && parts[0] === "o" && parts[1]) {
    return { provider: "recruitee", board: host.split(".")[0], jobId: parts[1], region: "global" };
  }

  if (host === "apply.workable.com") {
    if (parts[0] === "j" && parts[1]) return { provider: "workable", board: "", jobId: parts[1], region: "global" };
    const jobIndex = parts.indexOf("j");
    if (jobIndex === 1 && parts[2]) return { provider: "workable", board: parts[0], jobId: parts[2], region: "global" };
  }

  return null;
}

async function fetchJson(url, timeoutMs = 15000) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": USER_AGENT },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  return response.json();
}

export async function inspectUrl(url, timeoutMs = 15000, expected = {}) {
  try {
    const response = await fetch(url, {
      headers: { accept: "text/html,application/xhtml+xml", "user-agent": USER_AGENT },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs)
    });
    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("text") || contentType.includes("html")
      ? (await response.text()).slice(0, 1_000_000)
      : "";
    const closureSignals = findClosureSignals(body);
    const urlRejection = findUrlRejection(url, response.url);
    const visibleText = stripHtml(body).toLowerCase();
    const expectedTitleVisible = !expected.title || visibleText.includes(String(expected.title).toLowerCase());
    const expectedCompanyVisible = !expected.company || visibleText.includes(String(expected.company).toLowerCase());
    const identityPassed = expectedTitleVisible && expectedCompanyVisible;
    return {
      requestedUrl: url,
      finalUrl: response.url,
      httpStatus: response.status,
      ok: response.ok,
      contentType,
      closureSignals,
      urlRejection,
      expectedTitleVisible,
      expectedCompanyVisible,
      identityPassed,
      passed: response.ok && closureSignals.length === 0 && !urlRejection && identityPassed,
      checkedAt: new Date().toISOString()
    };
  } catch (error) {
    return {
      requestedUrl: url,
      ok: false,
      passed: false,
      error: error instanceof Error ? error.message : String(error),
      checkedAt: new Date().toISOString()
    };
  }
}

function includesQuery(job, query) {
  if (!query) return true;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = [job.title, job.company, job.location, job.description, job.team, job.type]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return terms.some((term) => text.includes(term));
}

function looksRemote(job) {
  const text = [job.location, job.description, job.workplaceType]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return /remote|work from home|anywhere|distributed/.test(text);
}

export async function listAtsJobs({ provider, board, region = "global", query = "", remoteOnly = false, limit = 50 }) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
  let jobs = [];

  if (provider === "lever") {
    const apiHost = region === "eu" ? "api.eu.lever.co" : "api.lever.co";
    const data = await fetchJson(`https://${apiHost}/v0/postings/${encodeURIComponent(board)}?mode=json`);
    jobs = data.map((job) => ({
      provider,
      board,
      id: job.id,
      title: job.text,
      company: board,
      location: job.categories?.location || "",
      type: job.categories?.commitment || "",
      team: job.categories?.team || "",
      workplaceType: job.workplaceType || "",
      description: job.descriptionPlain || stripHtml(job.description || ""),
      detailUrl: job.hostedUrl,
      applyUrl: job.applyUrl,
      publishedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
      canonicalStatus: "published"
    }));
  } else if (provider === "greenhouse") {
    const data = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`);
    jobs = (data.jobs || []).map((job) => ({
      provider,
      board,
      id: String(job.id),
      title: job.title,
      company: board,
      location: job.location?.name || "",
      type: "",
      team: (job.departments || []).map((item) => item.name).join(", "),
      workplaceType: "",
      description: stripHtml(job.content || ""),
      detailUrl: job.absolute_url,
      applyUrl: job.absolute_url,
      publishedAt: job.updated_at || null,
      canonicalStatus: "published"
    }));
  } else if (provider === "ashby") {
    const data = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=true`);
    jobs = (data.jobs || []).filter((job) => job.isListed !== false).map((job) => ({
      provider,
      board,
      id: String(job.id || job.jobUrl?.split("/").filter(Boolean).pop() || ""),
      title: job.title,
      company: board,
      location: job.location || "",
      type: job.employmentType || "",
      team: job.team || job.department || "",
      workplaceType: job.workplaceType || (job.isRemote ? "Remote" : ""),
      description: job.descriptionPlain || stripHtml(job.descriptionHtml || ""),
      detailUrl: job.jobUrl,
      applyUrl: job.applyUrl || job.jobUrl,
      publishedAt: job.publishedAt || null,
      compensation: job.compensation || null,
      canonicalStatus: "published"
    }));
  } else if (provider === "smartrecruiters") {
    const data = await fetchJson(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board)}/postings?limit=100`);
    jobs = (data.content || []).map((job) => ({
      provider, board, id: String(job.id || job.uuid), title: job.name,
      company: job.company?.name || board, location: job.location?.fullLocation || "",
      type: job.typeOfEmployment?.label || "", team: job.department?.label || "",
      workplaceType: job.location?.remote ? "Remote" : (job.location?.hybrid ? "Hybrid" : ""),
      description: "", detailUrl: `https://jobs.smartrecruiters.com/${board}/${job.id}`,
      applyUrl: `https://jobs.smartrecruiters.com/${board}/${job.id}`,
      publishedAt: job.releasedDate || null, canonicalStatus: "published"
    }));
  } else if (provider === "recruitee") {
    const data = await fetchJson(`https://${encodeURIComponent(board)}.recruitee.com/api/offers`);
    jobs = (data.offers || []).map((job) => ({
      provider, board, id: String(job.id || job.slug), title: job.title,
      company: job.company_name || board, location: [job.city, job.country].filter(Boolean).join(", "),
      type: job.employment_type || "", team: job.department || "",
      workplaceType: job.remote ? "Remote" : "", description: stripHtml(job.description || ""),
      detailUrl: `https://${board}.recruitee.com/o/${job.slug}`,
      applyUrl: `https://${board}.recruitee.com/o/${job.slug}/c/new`,
      publishedAt: job.published_at || null, canonicalStatus: "published"
    }));
  } else if (provider === "workable") {
    if (!board) throw new Error("Workable verification requires the employer account slug.");
    const data = await fetchJson(`https://www.workable.com/api/accounts/${encodeURIComponent(board)}?details=true`);
    jobs = (data.jobs || []).map((job) => ({
      provider, board, id: String(job.shortcode), title: job.title, company: data.name || board,
      location: (job.locations || []).map((item) => [item.city, item.region, item.country].filter(Boolean).join(", ")).join("; "),
      type: job.employment_type || "", team: job.department || "",
      workplaceType: job.telecommuting ? "Remote" : "", description: stripHtml(job.description || ""),
      detailUrl: `https://apply.workable.com/${board}/j/${job.shortcode}/`,
      applyUrl: `https://apply.workable.com/${board}/j/${job.shortcode}/apply/`,
      publishedAt: job.published_on || null, canonicalStatus: "published"
    }));
  } else {
    throw new Error(`Unsupported ATS provider: ${provider}`);
  }

  return jobs.filter((job) => includesQuery(job, query))
    .filter((job) => !remoteOnly || looksRemote(job))
    .slice(0, safeLimit);
}

export async function verifyAtsJobUrl(url, expected = {}) {
  const parsed = parseAtsUrl(url);
  if (!parsed) {
    return {
      url,
      verified: false,
      status: "unsupported_url",
      reason: "URL is not a recognized supported ATS job-detail URL.",
      checkedAt: new Date().toISOString()
    };
  }

  try {
    const jobs = await listAtsJobs({
      provider: parsed.provider,
      board: parsed.board,
      region: parsed.region,
      limit: 100
    });
    let job = jobs.find((item) => String(item.id) === String(parsed.jobId) || item.detailUrl === url);
    if (!job) {
      return {
        url,
        provider: parsed.provider,
        board: parsed.board,
        jobId: parsed.jobId,
        verified: false,
        status: "not_in_current_published_list",
        checkedAt: new Date().toISOString()
      };
    }

    if (parsed.provider === "smartrecruiters") {
      const detail = await fetchJson(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(parsed.board)}/postings/${encodeURIComponent(parsed.jobId)}`);
      job = { ...job, description: stripHtml(Object.values(detail.jobAd?.sections || {}).join(" ")),
        applyUrl: detail.applyUrl || job.applyUrl };
    }

    const normalizedExpectedTitle = String(expected.title || "").trim().toLowerCase();
    const titleMatchesDiscovery = !normalizedExpectedTitle || String(job.title || "").trim().toLowerCase() === normalizedExpectedTitle;
    if (!titleMatchesDiscovery) {
      return { url, provider: parsed.provider, board: parsed.board, jobId: parsed.jobId,
        verified: false, status: "canonical_identity_mismatch", expectedTitle: expected.title,
        canonicalTitle: job.title, checkedAt: new Date().toISOString() };
    }

    const [detailCheck, applyCheck] = await Promise.all([
      inspectUrl(job.detailUrl || url, 15000, { title: job.title }),
      inspectUrl(job.applyUrl || job.detailUrl || url)
    ]);
    const verified = detailCheck.passed && applyCheck.passed;
    return {
      ...job,
      verified,
      status: verified ? "verified_live" : "published_but_url_check_failed",
      canonicalCurrentStatus: "pass",
      liveDirectAccess: detailCheck.passed ? "pass" : "fail",
      activeApplicationPath: applyCheck.passed ? "pass" : "fail",
      discoverySources: expected.discoverySources || [],
      originalPublishingSource: parsed.provider,
      finalApplicationUrl: job.applyUrl || job.detailUrl || url,
      identityCrossCheck: titleMatchesDiscovery ? "pass" : "fail",
      detailCheck,
      applyCheck,
      checkedAt: new Date().toISOString()
    };
  } catch (error) {
    return {
      url,
      provider: parsed.provider,
      board: parsed.board,
      jobId: parsed.jobId,
      verified: false,
      status: "verification_error",
      error: error instanceof Error ? error.message : String(error),
      checkedAt: new Date().toISOString()
    };
  }
}

export async function discoverRemotiveJobs({ query = "", limit = 20 }) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 20, 50));
  const endpoint = new URL("https://remotive.com/api/remote-jobs");
  if (query) endpoint.searchParams.set("search", query);
  endpoint.searchParams.set("limit", String(safeLimit));
  const data = await fetchJson(endpoint.toString());
  return (data.jobs || []).map((job) => ({
    source: "Remotive",
    sourceId: String(job.id),
    title: job.title,
    company: job.company_name,
    location: job.candidate_required_location,
    type: job.job_type,
    salary: job.salary || null,
    publicationDate: job.publication_date,
    description: stripHtml(job.description || ""),
    sourceUrl: job.url,
    verificationLevel: "discovery_only",
    verified: false,
    warning: "Remotive data may be delayed. Verify the employer or canonical ATS URL before recommending."
  }));
}

export async function discoverRemoteBoardJobs({ source, query = "", limit = 20 }) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 20, 100));
  const term = String(query || "").trim().toLowerCase();
  let jobs = [];

  if (source === "remotive") return discoverRemotiveJobs({ query, limit: safeLimit });

  if (source === "remoteok") {
    const data = await fetchJson("https://remoteok.com/api");
    jobs = (Array.isArray(data) ? data : []).filter((item) => item?.id).map((job) => ({
      source: "Remote OK", sourceId: String(job.id), title: job.position, company: job.company,
      location: job.location || "Remote", type: "", salary: job.salary_min || job.salary_max
        ? `${job.salary_min || "?"}-${job.salary_max || "?"}` : null,
      publicationDate: job.date || null, description: stripHtml(job.description || ""),
      sourceUrl: job.url || job.apply_url, verificationLevel: "discovery_only", verified: false,
      warning: "Credit Remote OK and verify the canonical employer or ATS URL before recommending."
    }));
  } else if (source === "himalayas") {
    const data = await fetchJson("https://himalayas.app/jobs/api");
    jobs = (data.jobs || []).map((job) => ({
      source: "Himalayas", sourceId: job.guid || job.applicationLink, title: job.title,
      company: job.companyName, location: (job.locationRestrictions || []).join(", ") || "Remote",
      type: job.employmentType || "", salary: job.minSalary || job.maxSalary
        ? `${job.currency || ""} ${job.minSalary || "?"}-${job.maxSalary || "?"}/${job.salaryPeriod || ""}`.trim() : null,
      publicationDate: job.pubDate ? new Date(job.pubDate * 1000).toISOString() : null,
      description: stripHtml(job.description || job.excerpt || ""), sourceUrl: job.applicationLink || job.guid,
      verificationLevel: "discovery_only", verified: false,
      warning: "Verify the canonical employer or ATS URL before recommending."
    }));
  } else if (source === "4dayweek") {
    const data = await fetchJson("https://4dayweek.io/api/jobs");
    jobs = (data.jobs || []).filter((job) => !job.is_expired).map((job) => ({
      source: "4 Day Week", sourceId: String(job.id), title: job.title,
      company: job.company_name || job.company?.name, location: (job.locations || [])
        .map((location) => [location.city, location.country].filter(Boolean).join(", ")).join("; "),
      type: job.schedule_type || "", salary: job.salary || null,
      publicationDate: job.posted ? new Date(job.posted * 1000).toISOString() : null,
      description: "", sourceUrl: `https://4dayweek.io/remote-job/${job.slug}`,
      workplaceType: job.work_arrangement || "", verificationLevel: "discovery_only", verified: false,
      warning: "Verify the canonical employer or ATS URL before recommending."
    }));
  } else {
    throw new Error(`Unsupported remote board: ${source}`);
  }

  return jobs.filter((job) => !term || [job.title, job.company, job.description]
    .filter(Boolean).join(" ").toLowerCase().includes(term)).slice(0, safeLimit);
}
