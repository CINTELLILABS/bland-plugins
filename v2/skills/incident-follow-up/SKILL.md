---
name: incident-follow-up
description: Use when an incident is over and someone needs the list of people to contact ("which callers still need a human to follow up after yesterday's booking outage", "build the recovery list", "who was affected by the outage", "give operations a worklist of the failed bookings", "which of those callers got through later"). Joins the incident window to later outcomes and returns one row per unresolved request, with recovered callers and unaffected routes excluded.
---

# Build the follow-up list after an incident

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

Turn an incident into recovery work: one row per customer request that is
still unresolved. Retrieval belongs to
[analytics-cohorts](../analytics-cohorts/SKILL.md) and
[call-analysis](../call-analysis/SKILL.md). No fetch scripts or route searches.

## Collect first

- The window, in UTC and in the account's time zone.
- The agent or route that was affected, and the ones that were not.
- The failure signature: a tool error, a transfer to reception, an outcome
  value.
- What counts as resolved: a later successful call, a saved booking, a
  disposition value.

## Workflow

Budget: one cohort for the window, one for later attempts, the detail reads
the join needs.

1. **Affected calls.** Build a cohort for the window, the affected agent and
   the failure signature ([predicate grammar](../analytics-cohorts/references/grammar.md)).
   Record the predicate and the count. Read the ids.
2. **Later attempts.** Build a second cohort from the start of the window
   to now, same agent, every outcome. Match callers across the two from the
   call records. A recovery is a success after that caller's failed attempt,
   inside the window or after it.
3. **Join in code.** Save both sets in workspace files and classify each
   affected request ([analysis recipe](../call-analysis/references/analysis.md)):

| State | Rule | Goes to |
|---|---|---|
| Unresolved | No later success for the same request | The worklist, once |
| Recovered | A later call or record shows success | Dropped, counted |
| Awaiting record | Success depends on a business record nobody has read | A separate review queue |
| Not affected | Outside the window, route or signature | Excluded, counted |

4. **Deduplicate.** Several calls about one unresolved request are one row,
   with every call id listed.
5. **Deliver.** A CSV per the
   [deliverables](../call-analysis/references/analysis.md#deliverables): caller,
   request, reason for follow-up, call ids, first and last attempt. Escape
   formula characters. Report the accounting:

```text
affected = unresolved + recovered + awaiting record
```

## Acceptance check

Seed a failed booking, a retry that succeeds inside the window, one that
succeeds after it, two calls about one
unresolved request, and a call on an unaffected route. The failed request
appears once, both recovered ones drop out, the unaffected route is excluded,
and the list matches a hand-labeled one.

## Confirm before

Nothing is written. Calling or texting the list is a separate, confirmed step
through [outbound-calls](../outbound-calls/SKILL.md) or
[agent-channels](../agent-channels/SKILL.md).

## Refusals and limits

- A condition the cohort grammar cannot express: say so, and classify from
  the call details instead.
- Today's calls can be missing from the lake. State how fresh the data is.

## Do not

- List a caller twice, or keep one who already got through.
- Count a caller as recovered from a transcript line. Use the outcome or the
  record ([call-outcome-verification](../call-outcome-verification/SKILL.md)).
- Contact anyone, or put caller data in chat instead of the file.
