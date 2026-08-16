# Output format

Follow the user's language. Keep original job titles and quote only short requirement phrases when necessary.

## Search summary

Start with:

- the interpreted goal;
- hard constraints used;
- source classes searched;
- date checked;
- any important limitation, such as login-only sources.

## Shortlist

Target 8–15 verified-live items. If fewer than eight pass every gate after reasonable multi-platform coverage, return the smaller truthful set and state `有效职位：N；目标：8–15` for Chinese output or `Verified live: N; target: 8–15` otherwise. For each item include:

1. Title and employer/client
2. Discovery source(s)
3. Original employer-controlled publishing source
4. Opportunity type
5. Remote scope and eligible geography
6. Hours/timezone when stated
7. Compensation exactly as stated, or “not disclosed”
8. Fit score and evidence confidence
9. Two or three concrete match reasons
10. Explicit gaps or unknowns
11. Work-authorization risk
12. Publication/update date when available
13. Direct job-detail URL
14. Current role-specific application URL
15. Access label
16. Exact live verification timestamp with timezone
17. Verification evidence: named-role detail, closure scan, Apply-path result, canonical current-list check, and repost-to-canonical identity match

For preliminary results, add a compact requirements row or list showing:

- required skills;
- preferred skills;
- demonstrated matches;
- unconfirmed skills to ask the user about;
- confirmed gaps.

Use a compact table only when cells remain readable. Otherwise use short repeated entries.

## Excluded or secondary leads

Optionally summarize why otherwise-promising items were excluded, especially when that teaches the user about geography, authorization, experience, or schedule constraints.

## Interpretation

End with:

- strongest recurring role family;
- common missing requirement;
- one suggested refinement;
- one or two next actions.

Do not overload the user with generic advice. The value is a verified, explained shortlist.

When authorization or material skills remain unknown, label the list `preliminary`, ask a short grouped set of follow-up questions, and state that final ranking will follow the answers.

Never place redirected, unavailable, login-to-view, onboarding-gated, cached-only, static-only, suspected-closed, or unverified URLs in the shortlist. Put access-gated platforms in a separate `Search these platforms after signing in` section with the exact search phrase and filters; do not describe those entries as verified openings. Do not publish a direct link under a heading that implies current availability unless every live gate passed.

## Source status table

Every search response must include a source status table with: platform, access mode, candidates discovered, listings opened/checked, fully verified, excluded, primary exclusion reasons, and technical/login barriers. An access failure is never a zero-result search. Keep discovery-only and unverified leads outside the verified count.

## Provenance fields

Keep `discovery_sources`, `original_publishing_source`, and `final_application_url` distinct. When duplicates merge, retain every discovery source but show one canonical employer-controlled role and application link.

## Evaluate-one format

When evaluating a single opportunity, return:

- verdict: prioritize / consider / stretch / avoid;
- hard-constraint status;
- stated-condition fit score;
- remote-scope classification;
- evidence confidence;
- matching evidence;
- gaps and questions to verify;
- scam or quality signals;
- resume sections the user should adjust themselves.
