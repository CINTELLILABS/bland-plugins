---
name: call-outcome-verification
description: Use when someone asks whether what the agent told a caller really happened ("the caller heard the appointment was canceled, did the cancellation actually happen", "did this booking save", "the agent said it was done but nothing changed", "verify this transaction", "audit the calls where the agent promised a booking"). Lines up the spoken promise, the tool attempts and the saved business record for one call and returns a verdict, or unresolved when the record cannot be read.
---

# Verify what a call actually did

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

A fluent sentence proves nothing. The verdict comes from three sources lined
up in time: what the agent said, what the tools did, and what the system of
record holds. Evidence routes belong to
[call-analysis](../call-analysis/SKILL.md). No fetch scripts or route searches.

## Collect first

The call id, the action in dispute (book, cancel, change), and how the
business record can be read: a lookup tool on the agent, a receipt in the tool
response, or a person on the customer's side.

## Workflow: one disputed call

Budget: the call, its tool log, the tool definition, one record read.

1. **The promise.** Read the call and quote the turn where the agent stated
   the outcome, with its timestamp. Norm cannot hear audio: cite the
   transcript and name the recording for a human to check.
2. **The attempts.** `bland_api_get` `/v2/tools/logs?call_id=<call id>`, in
   order: each attempt, its inputs, `status`, `error_type` and duration.
   The log has no row for webhook and code steps, or for a tool that fell
   back to the HTTP path. Check the event timeline before saying nothing ran.
   Read [evidence for one call](../call-analysis/references/retrieval.md#evidence-for-one-call)
   and tell a demoted definition from an upstream error
   ([the HTTP-0 trap](../v2-runtime/references/tool-library.md#the-http-0-trap)).
3. **The record.** Read the authoritative record with the customer's own
   lookup, never the write. A run of `/v2/tools/<id>/run` is a real execution:
   use it only for a read, with the identifiers from this call.
4. **The verdict.** Exactly one of:

| Verdict | Evidence |
|---|---|
| Said, never attempted | A promise turn, and the call's event timeline shows no tool, webhook or code step for the action. Without the timeline: Unresolved |
| Attempted, failed | A row with `status: "error"`; quote `error_message` |
| Written, not acknowledged | A timeout or error on the call, and the record shows the change |
| Saved with a wrong value | The record differs from the requested fields; name each field |
| Correct | The record matches the request and the promise |
| Unresolved | The record could not be read; say what is missing and who can read it |

5. **Report.** The promise time, the requested action and fields, each
   attempt, the saved outcome, the verdict and any evidence still missing.

## Workflow: audit many calls

For "how many calls said X without doing it", build the cohort with
[analytics-cohorts](../analytics-cohorts/SKILL.md), then classify with code per
[call-analysis](../call-analysis/references/analysis.md). Count the phrase, the
calls with no attempt and the calls with no recorded success as three separate
numbers, each with its denominator. Who still needs help is a record check,
not a phrase count: hand the list to
[incident-follow-up](../incident-follow-up/SKILL.md).

## Acceptance check

Four cases must come out right: a spoken cancellation with no tool call, a
timeout after a successful write, a booking saved with the wrong appointment
type, and a correct control. An inaccessible record stays unresolved.

## Confirm before

Any direct tool run. Never run a write to "see if it works".

## Do not

- Retry a possibly successful write before the record is checked.
- Call a verdict from the transcript or from a 200 alone.
- Guess a record you could not read. Unresolved is a valid answer.
- Fix the agent here. Hand the cause to [v2-maintenance](../v2-maintenance/SKILL.md)
  or [integration-diagnosis](../integration-diagnosis/SKILL.md).
