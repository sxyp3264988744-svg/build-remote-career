# Source routing

Treat this as a routing catalog, not a promise of access or completeness. Confirm that a source is currently active before relying on it. Use official pages and current listings whenever possible.

## General sources

Use for broad coverage and established employers:

- LinkedIn Jobs
- Indeed
- Glassdoor
- Google job results
- Wellfound for startups
- Welcome to the Jungle
- Built In for technology ecosystems

## Remote-focused sources

Use when location flexibility is central:

- We Work Remotely
- Remote OK
- Remotive
- Working Nomads
- Himalayas
- FlexJobs
- 4 Day Week

Inspect geography carefully. Remote-only boards still contain country- and timezone-limited listings.

## Student and early-career sources

- Handshake public employer or university pages only
- School or university career centers
- WayUp
- Internshala for relevant markets
- Employer internship and early-career pages
- Government or nonprofit youth-employment portals when applicable

## Freelance and contract sources

- Upwork public project pages only
- Fiverr public service or opportunity pages only
- Contra
- Freelancer
- PeoplePerHour
- Guru
- Toptal when the user's experience fits its screening model

Also search portfolio communities and professional associations for the user's field.

## Niche routing examples

- Design and creative: Behance, Dribbble, creative-industry boards, agency career pages
- Software and data: technology boards, startup boards, open-source communities, employer sites
- Education and tutoring: established teaching marketplaces, school/provider career pages
- Writing and translation: publishing, localization, and language-service boards
- Nonprofit and social impact: sector-specific boards and organization sites
- Customer support, operations, sales, marketing, finance, and HR: remote boards plus employer sites

Verify each named niche source at search time; availability and reputation change.

## Employer-site expansion

When a relevant listing or company appears:

1. Open the employer's official careers page.
2. Search related titles and teams.
3. Check whether the original listing is live.
4. Prefer the official application URL.
5. Look for location, employment-type, and remote-policy details omitted by reposts.

Employer career pages and public ATS detail pages are the preferred final destination. Use job boards for discovery, then replace the board link with the current employer/ATS link when available.

## Query construction

Combine role synonyms with constraint terms. Examples:

- `("content creator" OR "video editor") remote internship bilingual`
- `site:company.example/careers remote marketing intern`
- `worldwide remote part-time customer support bilingual`
- `freelance short-form video editor 10 hours per week`

Search in the user's language and in the likely hiring language. Avoid one giant query. Use separate queries for role families and source classes.

## Access limitations

Never bypass authentication, membership, payment, robots controls, or platform restrictions. When a platform is not directly accessible:

- provide a legitimate search or category URL;
- give the exact filters and query terms;
- report the source as `public access limited` without asking the user to sign in;
- keep unverifiable results out of the verified shortlist.

Do not send a deep link merely because a search engine exposes its text. Test the exact link. If it redirects to a generic platform page or forces onboarding before the description is visible, treat the platform as discovery-only and return search instructions separately.

## Implemented access matrix

Use `list_job_sources` as the machine-readable source of truth.

- Automated public search: LinkedIn, Indeed, Glassdoor, ZipRecruiter, Google Jobs, Bayt, BDJobs.
- Automated remote feeds: Remotive, Remote OK, Himalayas, 4 Day Week.
- Automated employer-board search and verification: Greenhouse, Lever, Ashby, SmartRecruiters, Recruitee, Workable.
- Tenant-specific public browser search: Workday, BambooHR, Personio, iCIMS, Taleo/Oracle, SAP SuccessFactors.
- Public browser search: We Work Remotely, Working Nomads, Wellfound, Built In, Welcome to the Jungle, Behance, Dribbble, WayUp, Internshala, Contra.
- Public-surface-only routing: Handshake, Upwork, Fiverr, FlexJobs, Freelancer, PeoplePerHour, Guru, Toptal. Never sign in; use only role-specific information visible to the public.

The last three groups are routed as public sources but may not be represented as background HTTP scrapers. Report public readability and detail readability separately. Never request login or bypass authentication, CAPTCHAs, membership, robots controls, or payment restrictions.

## Required multi-platform coverage

For a normal search targeting 8–15 verified roles, make a reasonable attempt across all applicable classes rather than stopping after an ATS query:

1. General discovery: LinkedIn, Indeed, Glassdoor, ZipRecruiter, and Google Jobs.
2. Student discovery when applicable: public Handshake pages when readable, WayUp, university career centers, and employer internship/early-career pages.
3. Remote discovery: Remotive, Remote OK, Himalayas, We Work Remotely, Working Nomads, and 4 Day Week; use only FlexJobs information visible without login.
4. Freelance discovery when applicable: public Upwork, Fiverr, Contra, Freelancer, and PeoplePerHour pages only; skip any detail hidden behind login.
5. Canonical expansion and verification: Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Workday, and other employer careers pages.

Record every attempted source even when it fails. For each source retain access mode, candidates discovered, listings opened, verified, excluded, exclusion reasons, and technical/access blockers. `read_failure`, `public_access_limited`, `access_restricted`, and `temporarily_unavailable` are not zero-result states.

Employer and ATS pages are canonical verification sources but not the only discovery class. Preserve the initial discovery platform even after replacing its link with the employer-controlled detail and application URLs.
