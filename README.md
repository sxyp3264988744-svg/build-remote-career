# Build Remote Career

A Codex plugin for finding, verifying, deduplicating, and ranking current remote jobs, internships, part-time roles, freelance projects, and contract opportunities.

## What it does

- Searches public job boards, remote-work feeds, employer career pages, and official ATS sources.
- Uses public LinkedIn and other publicly visible job information without requiring a signed-in browser session.
- Separates discovery sources from the employer's final application source.
- Rejects expired, redirected, closed, inaccessible, or unverifiable postings.
- Deduplicates reposts and prefers the employer's official application link.
- Reports source coverage and returns fewer than the target count rather than padding results with invalid jobs.
- Evaluates role fit, location restrictions, availability, and work-authorization risk without overstating eligibility.

## Requirements

- Codex with plugin support
- Node.js 18 or newer
- Python 3 and `python-jobspy` for the optional JobSpy discovery sources

Install the optional JobSpy dependency with:

```bash
python3 -m pip install python-jobspy
```

If JobSpy is installed in a separate Python environment, set `BUILD_REMOTE_CAREER_JOBSPY_PYTHON` to that environment's Python executable before starting the MCP server.

## Install

Clone or download this repository, then install the repository folder as a local Codex plugin. You can also give the GitHub repository link to Codex and ask it to install the plugin from that repository.

The plugin does not require users to connect a logged-in LinkedIn, Handshake, or other job-platform browser session. Sources that cannot be publicly verified are reported as inaccessible or unverified and are not included in the formal recommendation list.

## Verify locally

```bash
npm test
```

The public-source acceptance checks can also be run with:

```bash
npm run test:source-acceptance
```

## Privacy and safety

The plugin does not apply for jobs or submit forms on the user's behalf. It does not request passport, visa, I-20, SEVIS, or other identity-document numbers. Users must independently confirm employment authorization and application requirements.

## License

MIT
