---
name: report-dashboards
description: Use when someone wants a report or dashboard file built from call data ("replace this Retool report with an HTML dashboard", "build a weekly report for the operations team", "make a customer-ready report of last week's booking results with our branding", "let me click a root cause and see the calls behind it", "send me the scores as a CSV"). Builds a self-contained HTML report with filters and drill-down, reconciled to a frozen export, with the metric definitions kept inspectable.
---

# Reports and dashboards from call data

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

The output is a file: a self-contained HTML page, with a CSV of the rows
behind it. Numbers come from reads run in this turn. Tiles on the Analytics
page belong to [analytics-cohorts](../analytics-cohorts/references/metrics.md);
the Sankey belongs to [analytics-authoring](../analytics-authoring/SKILL.md).
No fetch scripts or route searches.

## Collect first

- The audience, and whether it is internal or customer-facing.
- The period and the time zone.
- The source: an existing report to replace, or a reference export for a
  fixed week.
- Each metric's definition, in the customer's words, with its denominator.
- Account or plan filters, and who may see which rows.
- For a branded report: the approved template or an example, the logo,
  colors and the language to use.

## Workflow

Budget: one summary read, the aggregate queries, one cohort per drill-down,
one build, one reconcile pass.

1. **Freeze the data.** Fix the window. Aggregates come from
   `query_analytics` ([measurement](../analytics-cohorts/references/measurement.md#step-2-query_analytics));
   the calls behind a count come from a cohort
   ([analytics-cohorts](../analytics-cohorts/SKILL.md)); per-call fields come
   from [call retrieval](../call-analysis/references/retrieval.md). Save every
   result and its query in workspace files.
2. **Write the definitions.** One entry per metric in `definitions.json`:
   name, the customer's wording, the query, the denominator. The page shows
   them, so the next change can be asked for in plain language.
3. **Build one HTML file** with code. Inline the data, styles and script; no
   external requests. Include a date filter, the account or plan filter, the
   breakdown, and drill-down from each count to its calls and the grading
   rationale. Escape every caller-supplied string.
4. **Coverage.** When only some calls are graded, show graded over total
   beside every score. Never present a rate over graded calls as a rate over
   all calls.
5. **Reconcile.** Totals equal the export. Each drill-down returns exactly
   the calls behind its count. Change the date or plan and check again.
6. **Brand.** Apply the template's logo, palette, type and wording. Without
   approved assets, deliver unbranded and say so.
7. **Deliver** through the host's artifact mechanism, with the CSV
   ([deliverables](../call-analysis/references/analysis.md#deliverables)).
   Verify the returned link.

## Acceptance check

On a frozen week with graded and ungraded calls: totals reconcile to the
export, grading coverage uses the right denominator, every drill-down matches
its count, and a customer-scoped file holds only that customer's rows.

## Refusals and limits

- A static file has no access control. Scope by building one file per
  account with only its rows; never rely on a filter to hide data.
- A PDF needs a host that can render one. Otherwise deliver the HTML and say
  so.
- No schedule exists: a recurring report is regenerated on request.

## Do not

- Estimate, extrapolate or fill a gap; a `null` is "no number yet".
- Put the dataset in chat, or signed recording links in a shared file.
- Call a local categorization a platform evaluation result.
