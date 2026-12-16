# Metrics

> Draft — Day 2 (2026-12-16). No users yet; these are the metrics to
> instrument before launch, chosen for a lead-generation tool people
> use a few times a year — not a daily-use product.

## North Star metric

**Qualified savings identified per month** — the sum of monthly
savings across completed reports that clear $1,000/month, from
distinct companies. Why: it measures the exact thing Meterline sells
against (large, inefficient workloads), it grows only when the right
users complete real reports, and it cannot be gamed by vanity
traffic. Daily active users is the wrong answer: nobody audits their
LLM bill daily, and optimising for DAU would push the product toward
dashboards nobody asked for. A user who runs one report, saves
$2,000/month, and books a call is worth more than a thousand daily
visitors.

## Three input metrics that drive it

1. **Report completion rate** (visits → completed report). The form
   is the product; if people bounce, nothing downstream exists. The
   plain-English intake exists to move this number.
2. **Share of completed reports above $1,000/month savings.** This is
   targeting quality: are we reaching teams with real spend, or
   hobbyists with $12 bills? Channel mix moves this.
3. **Email capture rate on high-savings reports** (and call-booking
   rate from those emails). Savings identified but not captured is
   value given away with no pipeline.

## What to instrument first

In order: (1) funnel events — visit, intake submitted, form
completed, report viewed, email submitted, call booked — with the
savings band attached to each event; (2) report shares (public URL
views from a different session than the creator) because sharing is
the growth loop; (3) intake quality — how often users edit extracted
fields, and the fallback rate when the LLM call fails; (4) price
catalog freshness — days since each provider's prices were checked,
alerting when stale, because a wrong price destroys trust in every
number on the page.

## What number would make me change direction

- Report completion under 10% after the intake ships → the input
  problem is unsolved; pivot effort to usage-CSV import (upload your
  provider export, zero typing) before any new feature.
- High-savings share under 5% of completed reports after two
  distribution spikes → we are reaching the wrong audience; change
  channels (target engineering leads, not indie hackers) before
  changing the product.
- Email capture under 3% on high-savings reports → the report is not
  trusted or not valuable enough to save; invest in defensibility
  (sources, methodology) over distribution.
- Zero calls booked from the first 50 high-savings emails → the
  offer is wrong, not the tool; test a "we'll implement the top
  lever for you" offer instead of a sales call.
