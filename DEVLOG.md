# Dev log

Technical notes, commands and decisions too small for BUILD_LOG.md.
BUILD_LOG.md is the dated record; this is the working notebook.

## 2026-12-15 (Day 1)

- Repo created via the FRIDAY Bridge (`POST /user/repos`):
  https://github.com/surendra2304/meterline-llm-cost-optimizer
- Stack: Next.js 15 (App Router) + TypeScript, plain CSS, static export
  (`output: "export"`) for the GitHub Pages skeleton; route handlers
  land with the Vercel deploy (Day 3–4).
- Prices researched from official pricing pages + corroborating trackers,
  checked 2026-12-15. Two findings that changed the catalog:
  - Llama 3.3 70B is Enterprise-only on Groq and off Together
    serverless — excluded from the catalog entirely.
  - DeepSeek has peak/off-peak rates; engine uses peak (conservative).
- Engine lever order fixed: downgrade → caching → batch → routing →
  Meterline 20%. Invariant (lever savings sum to current − optimised)
  is a test, not a comment.
- Bug caught while writing tests: the tier filter in
  `cheapestQualifyingModel` compared tier numbers the wrong way round
  (tier 1 is best, tier 4 is cheapest). Fixed before the first commit;
  the test "downgrades a frontier chat workload to the cheapest tier-3
  model" now pins the correct behaviour (GLM-5.3 Flash for the test mix).
- `npm install` / `npm test` / `npm run build` — see BUILD_LOG.md Day 1
  for results.
- Deploy (Day 1 evening): static export pushed to `gh-pages` branch
  (commit 5d4b49e82edec77a0639f3a17344a50a961f77e5); Pages source gh-pages
  `/`, legacy build; live at
  https://surendra2304.github.io/meterline-llm-cost-optimizer/ — HTTP 200
  verified, hero + form markup served. CI green on latest main
  (d50fe22e, run 49546355281).
- push.py does NOT respect .gitignore — tsconfig.tsbuildinfo and
  next-env.d.ts were pushed in the Day 1 tree despite being ignored.
  Fixed by adding them to EXCLUDE_FILES; Day 2's first push drops them
  from the tree. Lesson: push.py's exclusion list must mirror .gitignore.
