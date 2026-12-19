# Demo video and screenshots — capture plan

The brief's submission form asks for 3+ screenshots and a demo video
link, captured from the **live** URL (localhost screenshots don't
count):

Live URL: https://meterline-llm-cost-optimizer-phi.vercel.app

Status on Day 5 (2026-12-19): **not captured yet.** The build
environment has no usable headless Chrome (same blocker as Lighthouse),
so no screenshots or video were fabricated from mockups. Capture is a
Day 6 task on a real browser before submitting. This file is the shot
list and script so capture takes minutes, not planning.

## Screenshots (capture at mobile width ~390px and desktop)

1. **Landing + plain-English intake** — hero, the description box with
   a realistic workload typed in ("We run a support bot on a frontier
   model, about 40k chats a month, long system prompt, and a nightly
   job that tags 200k tickets").
2. **Review-and-edit step** — extracted lines with inferred fields
   marked, before any results are shown. This is the AI-judgment shot.
3. **Results page** — headline current vs optimised spend, annual
   savings, per-line breakdown, top-3 comparison, lever chart. Use a
   workload with >$1,000/month savings so the Meterline call-to-action
   is visible.
4. **Shareable report** — a `/report/[id]` page (no email/company on
   it) plus, if possible, the link-preview card showing the dynamic OG
   image with the savings figure.

Save as `docs/screenshots/01-intake.png`, `02-review.png`,
`03-results.png`, `04-report.png` and reference them from README.md.

## Demo video (60–90 seconds, screen recording of the live site)

1. (0–10s) Cold open on the live URL: "This is Meterline Cost
   Optimizer — it shows what you overspend on LLM APIs."
2. (10–30s) Paste the plain-English workload, submit, show the
   extracted lines with inferred fields flagged; edit one number to
   show the review step is real.
3. (30–55s) Confirm and walk the results: current spend, optimised
   spend, annual savings, which lever contributes what, top-3 models.
4. (55–75s) Save the report with an email, open the shareable
   `/report/[id]` link, point out email/company are stripped and the
   preview image carries the savings figure.
5. (75–90s) Close on the honest paths: an already-efficient workload
   says so instead of inventing savings; with the AI unavailable the
   manual form still works. End on the live URL.

Upload the recording (unlisted is fine) and put the link in the
submission form and README.md. Do not edit in numbers, scores or
conversations that did not happen.
