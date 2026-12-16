# Go-to-market

> Draft — Day 2 (2026-12-16). Meterline is a fictional company created
> for this assignment; this plan is written as if launching for real.
> No traction numbers exist yet, so none are claimed.

## Target user

A founding engineer or engineering lead at a seed-to-Series-A startup
(5–50 people) whose product calls an LLM API in production and whose
monthly bill has crossed roughly $500. Not "AI startups" in general:
the person who gets the invoice alert, has no FinOps team, and picked
the model during the hackathon phase. Secondary: indie hackers and
small agencies running client workloads on one frontier model.

## The moment they need this

The bill shock. A usage alert, a finance question ("why is OpenAI
$3,000 this month?"), or a pricing-change email from a provider. What
they search: "reduce OpenAI API costs", "cheaper alternative to
[model] for classification", "prompt caching savings calculator",
"LLM cost optimization". They need an answer in minutes, without
giving a sales rep their usage data — which is why the tool asks for
no login and shows results before asking for an email.

## Where they spend time

- Hacker News (Show HN) and the "Ask HN: how do you cut LLM costs?"
  threads that recur every pricing change
- r/LocalLLaMA and r/LLMDevs on Reddit
- The Artificial Analysis and LMArena leaderboards (they already
  comparison-shop models there)
- LangChain / LlamaIndex Discord servers, AI Engineer summit community
- Newsletters: Latent Space, The Batch, Ben's Bites, TLDR AI

## First 100 users in 30 days, no paid budget

1. **Launch post (week 1).** A Show HN + r/LLMDevs post built around
   one honest, screenshot-able finding from the tool itself (e.g. "we
   priced 21 models across 7 providers; the median support-bot
   workload we modelled was 60%+ overpaying"). Every report has a
   shareable URL, so each post can link a live example report.
2. **Price-change moments (weeks 1–4).** Providers change prices
   monthly. Within hours of a change, publish "what the [provider]
   price change does to a typical workload" with a pre-filled report
   link. This is the recurring, free distribution spike.
3. **Leaderboard-adjacent content.** A short post per model release:
   "where [new model] actually fits — and what it replaces." Links
   back to a report pre-filled with that model.
4. **Community answers.** Answer cost questions in the Discords and
   subreddits above with a worked example and a report link, not a
   pitch. Two or three genuinely useful answers a week.
5. **Embeddable widget (bonus feature).** Let bloggers drop a
   mini-calculator into cost-optimization posts; each embed links
   back. Cheap to build once reports have public URLs.

## One channel only Meterline could use

Meterline sells committed-use capacity and runs a routing gateway, so
it sees *actual* aggregated, anonymised workload shapes across
customers: which task types dominate, what prefix shares look like,
where batchable traffic hides. No calculator competitor has that.
The channel: a quarterly, anonymised "State of LLM Spend" report
built from gateway data ("38% of classification traffic we route was
running on frontier models"), launched with the tool pre-filled with
the median workload from the report. The data is the marketing, and
only the gateway owner can publish it. (In this fictional brief the
data does not exist yet; the plan assumes Meterline's real gateway
telemetry, aggregated and anonymised with customer consent.)

## What good week-1 numbers look like

Assumptions, stated so they can be argued with: a Show HN front-page
post plus two community posts drive ~3,000 visits in week 1. If 25%
complete a report (750), 8% of those leave an email (60), and 5% of
emails with >$1,000/month potential savings book a call — that is
roughly 2–4 qualified calls in week 1. Below 10% report completion
means the form is too hard and the plain-English intake needs work;
below 3% email capture means the report is not valuable enough to
save. Both are fixable product problems, not distribution problems.
