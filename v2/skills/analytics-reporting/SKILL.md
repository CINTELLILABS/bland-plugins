---
name: analytics-reporting
description: Prepare a PDF or recurring performance report from Bland Analytics, explain changes in call outcomes, and compare with earlier reports. Use for a shareable report, evidence attachments, or a scheduled performance review.
---

# Analytics reports

Start with the decision the reader needs to make. Use the active organization, agent and authorized destination from the request. An automated run takes its time window from the scheduled occurrence so a delayed retry covers the same period.

For proactive per-agent reviews follow [investigate agent performance](references/agent-performance-review.md). It covers dashboard flow and loop evidence, transfer reasons, disposition quality and held-out repair tests, gains worth sharing, and when there is enough evidence to propose a change.

## Get the figures

Read [measurement](../analytics-cohorts/references/measurement.md) for the actual tools, filters and supported dimensions. Use the dashboard metric definition, including customer overrides. Query aggregate rows for the complete window, the comparable baseline and any breakdown that could explain a material change. At six-hour cadence compare equivalent local hours and name the timezone. Check completeness for each source. Use per-call lookups only for the small sample needed to investigate.

Keep a working snapshot of the observed rows, time bounds, filters, metric definitions, units and data-through time when known. Define what counts as an eligible call. For rates request the numerator and denominator explicitly when a ratio response omits them. Pool disjoint counts before dividing. The optional helper accepts baseline and current arrays of [matched, eligible] numeric pairs via stdin and returns both rates and their percentage-point change:

    node scripts/compare-rates.cjs < counts.json

Only feed it like-for-like, complete periods. Empty, partial and unclassified observations have different meanings. Describe which applies. Check whether traffic mix, agent version or disposition coverage changed before attributing a decline to an agent. A handoff started and a recipient connected are different measurements.

For an active A/B or rollout, use [experiment monitoring](references/experiment-monitoring.md) for arm attribution, comparable traffic, evidence sampling and progress updates.

## Check SIA findings against call evidence

When SIA is enabled and the current tools can read its findings, review high-impact flags for this agent during the reporting period. Keep SIA's recorded severity separate from your verdict. Use the [call evidence workflow](../call-analysis/references/retrieval.md) to inspect the affected calls you are authorized to read. Record how many were flagged, how many were reviewable, how many you reviewed, and how many actually showed the symptom. A repeated label, issue description, or count of linked calls does not independently verify a diagnosis.

For each material finding compare the expected behavior with what happened on the served version. Name the evidence for the symptom and, separately, for its proposed cause. A disconnect can corroborate a disconnect; it cannot establish that the bot gave the wrong answer. Check an unaffected comparable call when it helps rule out a competing explanation. Choose among confirmed, contradicted, and inconclusive. Record conflicting evidence and limit prevalence claims to the measured population. A single verified high-impact occurrence can warrant attention.

Include the most consequential new verified findings in the report with the next action. If a potentially critical flag lacks enough detail, label it as needing review; explain the missing observation and route it to an authorized reviewer when warranted. Reuse the [existing issue](../triage-issues/SKILL.md) for follow-up. Escalate as a platform defect only when independently verified evidence rules out the deployed agent, configuration and inputs. A scheduled review grants no new permission to publish changes, transmit recordings, or start billed tests.

## Write and deliver

Lead with the customer outcome, scope and magnitude. Describe what supports the interpretation and what remains unknown. A segment or recording can illustrate a mechanism. Estimate its prevalence from a defined cohort. Give one concrete next step. For a monitor, follow the requested cadence and quiet policy; distinguish a requested digest from an alert on change.

Use the [Bland branded document](../bland-branded-document/SKILL.md) for PDF and written reports. For a requested slide deck, use the [Bland branded deck](../bland-branded-deck/SKILL.md). Retain the dashboard metric definitions and number formats. In a Slack session that offers PDF delivery on the Analytics query tool, request `thread_pdf` with the query. The service renders the authorized rows and returns the attachment reference. Check the delivery receipt before telling the reader it posted. Workspace HTML can be generated separately for an editable copy. Use a finding as the page heading. Put the main chart, units and sample sizes on page one. Use Sankey ribbons only for measured flows; show missing telemetry explicitly. Build charts and a readable table from the same snapshot used for the Slack summary. Put the observed aggregate values in the PDF as selectable text with units, counts, time bounds and baseline so a downloaded copy stands on its own. A line shows change over time; ranked bars or a small table make differences between outcomes easy to see. Describe the chart's main finding in text. Check that totals reconcile and that headings, legends and rows survive rendering on every page.

When recording evidence is requested, select a call from the investigated cohort and identify its relevance in the PDF. Attach the playable file in the authorized Slack thread through the recording tool if available. Keep reusable recording URLs, raw audio and transcripts out of the archived aggregate report. Label transcript evidence as such. Claim playback, delivery or archiving only when the corresponding tool confirms it. If the attachment is unavailable, still deliver any separately authorized report and give the specific reason.

## Reopen and compare

When a durable authorized report workspace is available, save the final PDF and the aggregate snapshot together with the as-of date, metric definitions, reporting scope, and source period. Keep versions distinguishable so a later correction preserves what was originally reported. Use the monitor occurrence or report identifier to recognize a delivery retry. Honor the source audience when opening or sharing an earlier report, even in the same org. A temporary file in this session is only a working copy.

For “what changed since last week?”, load the prior snapshot through the authorized workspace. Compare definitions, scope, window length and timezone first. Explain changed definitions or query matching periods afresh. If the prior file is unavailable, label any new historical query as a reconstruction. Never claim to have opened the original unless it was retrieved.
