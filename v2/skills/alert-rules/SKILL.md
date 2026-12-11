---
name: alert-rules
description: Use when someone wants to design or check the rule behind an alert ("message the on-call channel when the silent-call rate exceeds 10% over five minutes", "how can we tell when callers are hitting dead air", "define a silent-call alert", "the alert fired on a quiet night", "false alarms after the clock change", "would this rule have caught last week's incident"). Turns a symptom into a threshold, a window and a minimum call count, backtests it on a known incident, a quiet period and a low-volume interval, then hands the create to automations.
---

# Design and validate an alert rule

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

An alert must fire on the incident and stay quiet otherwise. This skill owns
the rule and its proof. Routes, fields and delivery belong to
[automations](../automations/SKILL.md) and its
[alerts API](../automations/references/api.md#alerts). No fetch scripts or
route searches.

## Collect first

- The symptom in plain words, and the account or agent it applies to.
- A known incident window, and a period everyone agrees was healthy.
- Who should be told, and where.

## The four settings

Keep them apart; merging two of them causes most false alarms.

| Setting | Field | Example |
|---|---|---|
| Symptom on one call | `metric` with `operator` and `value` | a call with silences above a count |
| Share of calls | `percentage` | more than 10% of calls |
| Window | `lookback_ms` | the last 10 minutes |
| Denominator floor | `min_calls` | at least 20 calls in the window |

## Workflow

Budget: one list read, the previews, one confirmed create.

1. **Pick the metric.** `silence_count` for dead air; the full list and which
   ones need an enterprise plan are in the alerts API. A symptom no metric
   covers needs a `custom_condition` on a disposition or a judge.
2. **Draft the level.** Windows are fixed: 10 minutes, 30 minutes, 1, 3 or 24
   hours. "Five minutes" becomes 10; say so. Set `min_calls` so one bad call
   in a quiet hour cannot fire it.
3. **Backtest.** `call_bland_api` POST `/v1/alerts/preview?range=7d` with the
   draft. Nothing is sent. Check three windows:
   - the known incident: flagged;
   - the healthy period: quiet;
   - a low-volume interval (night, weekend): quiet, because of `min_calls`.
4. **Open the calls.** POST `/v1/alerts/preview/calls` for one flagged bar.
   Genuine dead air, or ordinary pauses? Adjust the per-call value, not the
   share.
5. **Clock changes.** Run the preview across the account's daylight-saving
   boundary before accepting the rule.
6. **Report the rule:** the four settings, the windows it would have flagged,
   sample calls, and what it cannot see.
7. **Create it** through automations, after the confirm. Delivery goes to
   email, a saved tool, or a Slack channel on the organization's Slack
   connection (`delivery.slack`, picked on the Alerts page).

## Acceptance check

Replay a known incident, a quiet period and a low-volume interval. The
incident window and its calls are flagged, the quiet controls stay quiet, and
the daylight-saving boundary was tested. With a rule of "more than 10%", a
window at 8% and one at exactly 10% do not fire; one at 12% does.

## Confirm before

Creating or changing an alert. `delivery.phone` places real calls at
CRITICAL: name the numbers.

## Refusals and limits

- There is no "send a test alert". The preview is the test.
- No schedule trigger exists. "Post the totals every morning" cannot be set
  up as an alert; say so.
- An enterprise-only metric on another plan: name it and stop.

## Do not

- Accept a rule that was never run against a healthy period.
- Lower `min_calls` to make an incident show up.
- Quote a rate without its window and call count.
