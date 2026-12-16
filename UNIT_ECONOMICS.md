# Unit economics

> Draft — Day 2 (2026-12-16). Meterline is fictional; every number
> below is an explicit assumption, not observed data. Rough numbers
> with stated assumptions beat no numbers.

## What a converted customer is worth

Assumptions:

- Meterline sells committed-use LLM capacity at 20% off list price
  (the brief's flat assumption) and keeps a gross margin on the
  capacity it resells. Assume Meterline's own committed-use cost is
  30% below list, so selling at 20% below list leaves a **10%-of-list
  gross margin** before support and infrastructure.
- A converted customer routes **$3,000/month of list-price-equivalent
  spend** through Meterline (a team whose report showed >$1,000/month
  of savings typically spends $2,000–$10,000/month; $3,000 is the
  conservative middle).
- Gross profit per customer: 10% × $3,000 = **$300/month**.
- Expected lifetime: 18 months (API workloads churn when products
  pivot; committed capacity also creates switching cost).
- **Lifetime gross profit ≈ $5,400 per converted customer.**

Sensitivity: at $1,000/month routed spend, LTV gross profit is
$1,800; at $10,000/month it is $18,000. The whole model lives or dies
on landing customers above ~$2,000/month of routed spend, which is
why the results page only pushes Meterline hard above $1,000/month
of identified savings.

## Customer acquisition cost by channel

The tool itself is nearly free to run: static hosting, a database row
per lead, one transactional email, and the intake LLM call capped at
$5/day total (see ARCHITECTURE.md). The real CAC is founder time.

| Channel | Cost assumption | Expected qualified leads | Implied CAC per call |
| --- | --- | --- | --- |
| Show HN / Reddit launch | ~10 h founder time, $0 cash | 2–4 calls (see GTM.md) | ~$0 cash; ~3 h per call |
| Price-change posts | ~2 h per post, monthly | 1–2 calls per spike | ~$0 cash |
| Community answers | ~3 h/week | 1 call/month | ~$0 cash |
| State of LLM Spend report | ~40 h/quarter (data + writing) | 5–15 calls/quarter | ~$0 cash, highest leverage |
| Paid search (not planned) | "reduce LLM API costs" CPC is unknown; assume $8/click, 25% report completion, 8% email, 5% call | — | ~$8,000 per call — clearly unviable at this LTV |

Paid acquisition does not work at these numbers; the tool has to earn
distribution through shareable reports and price-change moments.
That is a feature of the plan, not an oversight: the shareable
report URL is the growth loop.

## Conversion rates needed to be profitable

Funnel: visit → completed report → email → call booked → paying
customer. With ~$0 cash CAC, the tool is profitable at almost any
conversion rate; the binding constraint is founder time on calls.
Assume a call costs 1 hour all-in and founder time is valued at
$100/hour. Then a call must be worth >$100 in expected gross profit:
$5,400 × close rate > $100 ⇒ **close rate above ~2%** breaks even.
Realistically the bar should be much higher — if fewer than 1 in 10
calls closes, the targeting (who gets offered a call) is wrong.

Working backwards to the brief's question — what would have to be
true for this tool to drive **$1M ARR in 18 months**:

- $1M ARR of gross profit at $300/month per customer needs
  ~278 customers; at $1,000/month routed spend ($100/month margin)
  it needs ~833. (If $1M means routed revenue at 20% off list, it
  needs only ~35 customers at $3,000/month — the definition matters,
  so both are stated.)
- 278 customers in 18 months ≈ 16 new customers/month at steady
  state. At a 10% call→customer close rate that is 160 calls/month;
  at 5% email→call, 3,200 emails/month; at 8% report→email, 40,000
  reports/month; at 25% visit→report, **160,000 visits/month**.
- That is far beyond a launch spike. It requires the recurring
  channels to compound: every price change, every model release,
  the quarterly data report, and embeds. If visits plateau at
  10,000/month, the tool drives roughly $60–100k of annual gross
  profit — a good lead-gen asset, not a $1M ARR engine. The honest
  conclusion: the tool can plausibly *start* the pipeline; $1M ARR
  needs the gateway data channel and outbound to the high-savings
  segment the tool identifies.
