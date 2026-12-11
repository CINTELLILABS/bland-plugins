---
name: integration-diagnosis
description: Use when a customer integration is failing and someone wants the cause and an owner ("here is a failed booking call and a working one, show me the first difference", "the API returns 200 but booking fails", "what changed in their payload", "bookings fail in bursts", "who can fix this", "write the handoff for their engineering team"). Compares a failing exchange with a working one on the fields the agent consumes and returns the first failing step, the scope and a reproducible handoff.
---

# Diagnose a broken integration

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

A healthy HTTP status can hide the failure. Compare a failing exchange with a
working one against the same provider, on the fields the agent actually uses.
One tool run on one call: [tool-library](../tool-library/SKILL.md) "debug a
tool run". No fetch scripts or route searches.

## Collect first

A failing call id, a working call id through the same tool, the tool id, and
the agent version each call ran. No working example: ask for one, or find one
in step 4.

## Workflow

Budget: two tool-log reads, two timeline reads, one definition read, one
stats read, one cohort.

1. **Both exchanges.** `bland_api_get` `/v2/tools/logs?call_id=<call id>` for
   each call: inputs, `status`, `error_type`, `error_message`, the time. The
   log keeps no response body. Read each response from the call's event
   timeline, `/v1/pathway_calls/<call id>?v=2`
   ([call reads](../call-analysis/references/retrieval.md#api-surfaces)). A
   response found in neither: report the missing evidence and ask for a
   confirmed sandbox replay.
2. **The definition.** `bland_api_get` `/v1/tools/<id>`. List the response
   fields the agent reads: mapped variables, and fields a later step or
   condition depends on.
3. **First meaningful difference.** Walk those fields in order. Report the
   first one that is missing, empty or a different type: expected value,
   actual value, and what the agent did next because of it. A difference in a
   field nothing consumes is not the cause.
4. **Whose failure.** Read `error_type` and `error_message` first
   ([causes](../tool-library/references/how-it-works.md#when-it-goes-wrong)).
   No log row and "HTTP 0" on the call: the stored definition
   ([the HTTP-0 trap](../v2-runtime/references/tool-library.md#the-http-0-trap)).
   `ZodError`: the tool's inputs or schema. "REST API request failed" with
   401 or 403: the secret or connection; with 400, 404 or 422: the tool's
   URL or body; with 5xx: the provider. A success row with an incomplete
   body: the provider's data.
5. **Scope.** `/v2/tools/logs/stats?tool_id=<uuid>&group_by=error_type&status=error&period=week`
   for error counts. For incomplete-but-200 responses, build the affected
   cohort with [analytics-cohorts](../analytics-cohorts/SKILL.md) and give the
   time windows where successes and failures alternate.
6. **Handoff.** Write it for the system owner:

```text
What failed: <step and tool>
Expected: <field and value from the working exchange>
Actual: <field and value from the failing exchange>
Why it matters: <what the agent could not do>
Scope: <N of M calls, time windows in UTC>
Reproduce: <sanitized request, both responses>
Owner: <tool definition | provider | credential owner>
```

## Acceptance check

Given two HTTP 200 responses for one synthetic clinic, one with appointment
types and one without, the diagnosis names the missing data, shows the healthy
comparison and explains why booking became unavailable. The diagnosis is
scored apart from the provider's repair.

## Confirm before

Any direct tool run or replay. Use sandbox values; a replay is a real request.

## Refusals and limits

- `oauth_path_not_allowed` on tool routes: say "this connection cannot reach
  tool logs; read them on /dashboard/tools/analytics" and stop.
- Sanitize before sharing: no credentials, no caller data in the handoff.

## Do not

- Change the tool before the difference is named.
- Blame the provider on a status code alone, or clear it on one.
- Report a rate without its denominator and window.
- Verify one caller's saved record here; that is
  [call-outcome-verification](../call-outcome-verification/SKILL.md).
