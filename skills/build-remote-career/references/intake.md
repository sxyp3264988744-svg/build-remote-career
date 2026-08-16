# Minimum viable intake

Use the smallest set of questions needed for the current request. Infer nothing about legal eligibility.

## Core profile

- Current country or region
- Countries or regions where the user states they can work or contract
- Current stage: school, employed, unemployed, self-employed, career break, retired, or other
- Education and experience level
- Demonstrated skills, tools, languages, and portfolio evidence
- Desired role families or tasks; infer suggestions only when requested
- Opportunity types: internship, part-time, full-time, contract, freelance, project, or business lead
- Weekly availability and schedule/timezone constraints
- Minimum or target compensation, currency, and period
- Earliest start date
- Location scope: worldwide, named countries/regions, or no preference
- Explicit exclusions
- Source mode: public sources only, signed-in platforms, or hybrid
- Requested login-gated platforms, if any
- Whether an authorized browser connection is available and the user has manually signed in

## Conditional questions

Ask only when relevant:

- Age band when platform rules, minors, or working-hour rules may matter
- Student status and graduation date for internships
- Work-authorization or sponsorship needs when the role is employment in a regulated location
- Equipment, connectivity, travel, or synchronous-meeting limits
- Preferred employee versus contractor relationship
- Willingness to build a portfolio or learn a skill before applying
- Existing resume, LinkedIn, portfolio, or freelance profile

## Work-authorization checkpoint

Use this checkpoint when the user is a student, international student, immigrant, cross-border worker, minor, or otherwise may face work restrictions. Ask only the applicable questions:

- What status or authorization category applies in the place where the work will be performed?
- Is the authorization already approved, pending, or not yet requested?
- For a U.S. F-1 student: do they have CPT, pre-completion OPT, post-completion OPT, STEM OPT, another authorization, or none yet?
- Is the work required to relate to the user's major or academic program? What is that field?
- What start/end dates and weekly-hour limit apply?
- Are employment, internship, self-employment, work-for-hire, and independent-contractor arrangements treated differently under the user's authorization?
- In what physical country or region will the user perform the work?

Do not ask for an I-20, EAD, SEVIS, passport, visa, Social Security, or other document number. Do not interpret a user's answer as a legal conclusion. Use it to route and label results, then tell the user what must be verified with the appropriate official or qualified adviser.

For an F-1 student physically working in the United States with no approved CPT or OPT, record `current_work_authorization: not yet approved`. Keep four questions separate in every result: skill fit, platform application eligibility, employer authorization/sponsorship requirement, and whether the user may legally begin work now. Never describe eligibility to request CPT as present authorization, and never imply that remote, freelance, 1099, or a foreign client avoids U.S. authorization rules. Advise confirmation with the school's DSO or international-student office before work begins.

If the user has not answered, run only a preliminary search. Mark authorization as unknown and do not call the result legally eligible.

## Convert the intake

Create three internal lists:

**Hard constraints**

Confirmed conflicts eliminate a result. Common examples: location eligibility, work type, maximum hours, required language, minimum compensation, schedule, age/platform eligibility, or a mandatory credential.

**Preferences**

Use for ranking. Common examples: industry, company stage, async culture, career growth, creative versus operational work, mission, or preferred tools.

**Unknowns**

Keep visible. Common examples: sponsorship, permission to work abroad, exact weekly hours, compensation, or whether “remote” is worldwide.

## Requirement follow-up

For each promising listing, extract requirements into:

- `required`: explicit must-have skills, credentials, experience, language, portfolio, schedule, geography, and authorization;
- `preferred`: bonus or nice-to-have items;
- `demonstrated`: supported by the user's supplied profile or artifacts;
- `unconfirmed`: plausible but not yet supported;
- `gaps`: explicit mismatches.

Ask follow-up questions only for unconfirmed items that could change a hard gate or move the result meaningfully in the ranking. Combine related questions and avoid asking the user to repeat information already supplied.

## Exploration without a target role

Generate 3–5 role families from demonstrated evidence. For each, explain:

- why it is reachable now;
- the first proof or portfolio item needed;
- likely opportunity types;
- useful search terms;
- a realistic limitation.

Do not recommend a career solely because it is commonly labeled remote.
