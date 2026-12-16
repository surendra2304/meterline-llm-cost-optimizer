# Landing copy

> Draft — Day 2 (2026-12-16). Copy for the tool's landing page. The
> social proof block is mocked and labelled as such; everything else
> describes what the tool actually does today.

## Hero

**Headline (7 words):** Stop overpaying for LLM APIs.

**Subheadline (23 words):** Describe your workload in plain English.
See what you spend today, which cheaper models meet your quality bar,
and exactly what you'd save.

**Primary CTA:** Calculate my savings — free, no login

Secondary CTA: See an example report

## How it works (three steps)

1. **Describe your workload.** One sentence is enough — "support bot,
   40k chats a month, long system prompt" — or fill in the form.
2. **See the breakdown.** Current spend, the cheapest models that meet
   your quality bar, and what prompt caching, batch pricing and
   routing each save you. Every price traces to the provider's own
   pricing page.
3. **Share or save it.** Every report gets a public link you can send
   your team. Email yourself a copy if you want price-drop alerts.

## Social proof (MOCKED — not real users or quotes)

> *[Mocked for layout only — replace with real quotes after launch.]*
> "Found $1,900/month we were burning on classification calls to a
> frontier model." — *[mocked]* Engineering lead, Series A dev-tools
> startup
>
> *[Mocked]* "The first cost tool that told us we were already
> efficient. That's why I trusted the rest of the numbers." —
> *[mocked]* Founder, seed-stage support-automation company

## FAQ

**Is my data stored?**
Your workload description and form entries stay in your browser until
you choose to save a report. If you enter an email, we store the
report and your email so we can send you the link and price-drop
alerts. The public share link strips your email and company name;
only models, volumes and savings are shown. We don't sell data.

**How accurate is this?**
Prices are list prices from each provider's official pricing page,
checked weekly and dated on the page (sources are in the repo). The
math is deterministic — no AI touches the numbers. Two honest limits:
we model cache reads but not cache-write fees, so caching savings
are a slight upper bound; and quality tiers are a judgment backed by
public leaderboards, not a guarantee your evals will pass. Treat the
report as a shortlist to test, not a verdict.

**Do I need an account?**
No. Results come first; email is only asked for afterwards, to save
the report.

**Which models do you cover?**
Flagship, mid-tier and smallest models from OpenAI, Anthropic,
Google, Mistral and DeepSeek, plus open-weight models served by Groq
and Together AI — 21 models across 7 providers at launch.

**What is Meterline, and why is this free?**
Meterline sells committed-use LLM capacity at a discount and routes
requests to the cheapest model that can handle them. This tool is
free because teams with large, inefficient workloads are exactly who
Meterline can help — if your report shows over $1,000/month of
savings, we'll offer a call. If it shows you're already efficient,
we'll say so and leave you alone.
