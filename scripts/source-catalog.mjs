export const SOURCE_CATALOG = [
  ...["LinkedIn", "Indeed", "Glassdoor", "ZipRecruiter", "Google Jobs", "Bayt", "BDJobs"].map((name) => ({
    name, category: "general", mode: "automated_public", tool: "discover_public_jobs",
    verification: "employer_or_ats_required"
  })),
  ...["Remotive", "Remote OK", "Himalayas", "4 Day Week"].map((name) => ({
    name, category: "remote_board", mode: "automated_public", tool: "discover_remote_jobs",
    verification: "employer_or_ats_required"
  })),
  { name: "We Work Remotely", category: "remote_board", mode: "public_browser", reason: "Public RSS/page may block automated server requests." },
  { name: "Working Nomads", category: "remote_board", mode: "public_browser", reason: "Public site search; API contract is not stable." },
  ...["Wellfound", "Built In", "Welcome to the Jungle"].map((name) => ({
    name, category: "general", mode: "public_surface_only"
  })),
  ...["Greenhouse", "Lever", "Ashby", "SmartRecruiters", "Recruitee", "Workable"].map((name) => ({
    name, category: "official_ats", mode: "automated_company_board", tool: "search_ats_board",
    verification: "current_published_list_plus_detail_and_apply"
  })),
  ...["Workday", "BambooHR", "Personio", "iCIMS", "Taleo / Oracle", "SAP SuccessFactors"].map((name) => ({
    name, category: "official_ats", mode: "tenant_specific_public_browser",
    verification: "rendered_detail_and_application_path"
  })),
  ...["Handshake", "Upwork", "Fiverr", "FlexJobs", "Freelancer", "PeoplePerHour", "Guru", "Toptal"].map((name) => ({
    name, category: "limited_public_platform", mode: "public_surface_only",
    verification: "public_role_detail_and_canonical_source_required",
    reason: "Never sign in; exclude details hidden behind authentication or membership."
  })),
  ...["Behance", "Dribbble", "WayUp", "Internshala", "Contra"].map((name) => ({
    name, category: "specialist", mode: "public_surface_only",
    verification: "canonical_listing_required"
  }))
];

export function listJobSources({ category, mode } = {}) {
  return SOURCE_CATALOG.filter((source) => !category || source.category === category)
    .filter((source) => !mode || source.mode === mode);
}
