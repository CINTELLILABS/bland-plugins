---
name: canary-rollout
description: Use when a new agent version should take a small share of live calls before everyone gets it ("put 1% of traffic on the new version and tell me whether to expand or roll back", "canary this version", "is the canary safe to expand", "did calls stay on the new version after a transfer", "resume the canary"). Runs a guarded share on a live route, checks that every candidate call stayed on its version through transfers and re-entry, and returns expand or roll back with the calls behind the decision.
---

# Canary a new version on a live route

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

A canary is a staged rollout held at a small share until a business gate
passes. Routes, bodies and actions are in
[rollouts](../v2-lifecycle/references/rollouts.md); read it before the first
request. No fetch scripts or route searches.

## Collect first

- The live number and the agent it is bound to.
- The current production version and the candidate version.
- The approved traffic share, and who approved it.
- The business-success gate: a metric, a threshold and a minimum call count.
- Who owns the rollback, and the action agreed for a failed gate.

No approved share or no gate: stop and ask. A request to ship is not an
approval of either.

## Workflow

Budget: three pre-reads, one confirmed start, then reads per check.

1. **Pre-reads.** No live rollout, no active experiment, a production pin
   ([workflows](../v2-lifecycle/references/rollouts.md#workflows)). The
   candidate passed its staging checks
   ([agent-environments](../agent-environments/SKILL.md)).
2. **Start small.** A staged rollout whose first step is the approved share
   ([create body](../v2-lifecycle/references/rollouts.md#create-body)):
   `requires_approval: true` on the steps so the ramp waits for a person,
   `auto_finish: false` so it never promotes on its own, `assignment:
   "caller"` so a repeat caller stays on one arm, and a guardrail on the gate
   metric. Confirm, start, read back the status and share.
3. **Find the candidate calls.** Read the arm calls by the rollout's
   experiment id ([results and arm calls](../v2-lifecycle/references/rollouts.md#results-and-arm-calls)).
4. **Version integrity.** For each candidate call, check the version it ran
   from start to end, including after a transfer request or a return into
   the flow. A call that entered on the candidate and continued on another
   version is a defect: list it and hold the share.
5. **Read the gate.** The rollout metrics for both arms, with the window and
   the call counts. A rate on a handful of calls is not a result.
6. **Decide.** Return one of expand, hold or roll back, with the calls that
   support it. Act only after a confirm, with the matching
   [action](../v2-lifecycle/references/rollouts.md#actions-and-their-traffic-effect).

## Acceptance check

- A normal call, and a caller who asks for a human and then chooses to
  continue, both stay on the intended version and finish the supported path.
- A failing gate triggers the agreed stop or rollback.
- A staging-only pass leaves the live gate open. Say so.

## Confirm before

Starting, changing the share, `advance`, `rollback` and `finish`. Each one
changes what live callers get; `finish` is a production promote.

```text
About to <verb> the rollout on <agent>: <share before and after, version>.
This changes live calls now. Reply "yes" to proceed.
```

## Refusals and limits

- `403 ENTERPRISE_REQUIRED`: rollouts are not available to this
  organization. Stop; there is no workaround.
- One live rollout per agent. `409 CHECKS_BLOCKED` at finish: fix the agent
  and rerun the checks. Never force.

## Do not

- Expand on call volume alone, or on a text simulation.
- Leave `auto_finish` on for a canary.
- Roll back without naming the calls that failed the gate.
