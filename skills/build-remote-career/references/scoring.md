# Opportunity scoring

The score measures fit against the user's stated requirements. It is not a hiring probability.

## Gate on hard constraints

Classify every hard constraint as:

- `pass`: listing evidence satisfies it;
- `fail`: listing evidence conflicts with it;
- `unknown`: evidence is absent or ambiguous.

Exclude confirmed failures from the primary shortlist. A result with a crucial unknown may appear only with a visible verification warning.

Treat `live_direct_access`, `active_application_path`, and `canonical_current_status` as mandatory gates for the primary shortlist.

- `live_direct_access` passes when either the exact shared URL's final rendered state opens the named role or the supported official ATS verification tool confirms the same current-published job ID and a successful detail URL with no closure signal.
- `active_application_path` passes when either the browser reaches the normal role-specific application flow or the supported official ATS verification tool returns a successful role-specific application URL with no closure signal.
- `canonical_current_status` passes when the job ID is present in the employer-controlled current careers list or supported ATS current-published API. When no such source exists, require browser verification, record limited corroboration, and cap confidence at medium.

If any gate fails or cannot be checked in the current session, exclude the result from the primary shortlist regardless of skill-fit score. Search-engine recency, cache timestamps, HTTP success, static text, structured data, and form fields do not satisfy these gates.

## Weighted fit score

Score each dimension from 0 to 5, then calculate a weighted percentage:

| Dimension | Default weight |
|---|---:|
| Demonstrated skill/task match | 25 |
| Experience and seniority match | 15 |
| Location and remote eligibility | 20 |
| Schedule, hours, and timezone | 10 |
| Opportunity type and stability | 10 |
| Compensation alignment | 10 |
| Career or income-path value | 5 |
| Evidence quality and freshness | 5 |

Total weight: 100.

Adapt weights when the user makes one dimension especially important, but disclose material changes.

## Confidence

Report confidence separately:

- `high`: final rendered canonical page, active application path, and employer-controlled current-list cross-check all pass, and most critical facts are explicit;
- `medium`: canonical page and application path pass, but employer-list corroboration is unavailable or one non-status critical fact is ambiguous;
- `low`: repost, stale page, inaccessible source, or major facts missing.

Do not let a high fit score hide low evidence confidence.

## Recommendation bands

- 85–100: strong stated-condition fit; prioritize after verifying unknowns
- 70–84: plausible fit; review gaps before investing time
- 55–69: stretch or secondary option
- below 55: normally omit unless the user requests exploratory leads

## Unknown handling

Do not score unknown as fully matched. Use the neutral midpoint only for a noncritical preference. For critical eligibility, keep a visible gate warning and cap confidence at medium.

## Script input

`scripts/score_opportunity.py` accepts a JSON object or list with:

```json
{
  "id": "example",
  "hard_constraints": {
    "location": "pass",
    "hours": "unknown"
  },
  "dimensions": {
    "skills": 4,
    "experience": 3,
    "location": 5,
    "schedule": 3,
    "type": 4,
    "compensation": 2,
    "career_value": 4,
    "evidence": 5
  }
}
```

The script returns eligibility, fit percentage, band, and counts of unknown and failed gates.
