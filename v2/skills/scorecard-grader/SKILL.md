---
name: scorecard-grader
description: Use when a customer's QA scorecard should become an automated grader ("turn our supervisor's scorecard into a grader", "grade calls the way our QA team does", "show us the calls where the grader disagrees with the team", "how accurate is the grader", "is the grader ready to roll out"). Builds one judge per criterion, calibrates on labeled calls, and reports false passes, false failures and sample size on a held-out set before anything is called ready.
---

# Build a call grader from a QA scorecard

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

A grader is ready when it agrees with the customer's supervisor on calls it
has never seen, not when it runs. Judge routes and the calibration loop
belong to [evaluations](../evaluations/SKILL.md). No fetch scripts or route
searches.

## Collect first

- The scorecard: each criterion, its levels, and what counts as a critical
  failure.
- Calls the supervisor has already labeled, per criterion.
- The agreement threshold the supervisor will accept. Ask; do not pick one.

Fewer than about 20 labeled calls: say the result will be a first rubric, not
a calibrated grader.

## Workflow

Budget: per criterion, the calibration budget in evaluations; then one
held-out run.

1. **Split the labels** before anything else: a tuning set and a held-out
   set. Save both id lists. The held-out set is never used to tune.
2. **One judge per criterion.** Write the observable pass condition and the
   evidence it needs. A criterion that needs audio cannot be judged from a
   transcript; mark it.
3. **Calibrate on the tuning set** with the
   [platform loop](../evaluations/references/workflows.md#calibrate-the-judge):
   test run, annotate disagreements, align, review, re-run. Three rounds at
   most.
4. **Score the held-out set once**, with the judge versions frozen.
5. **Disagreement report**, per criterion:

| Number | Meaning |
|---|---|
| False passes | Grader passed, supervisor failed. The dangerous kind. |
| False failures | Grader failed, supervisor passed |
| Insufficient or failed | Not scored; never counted as agreement |
| Sample size | Held-out calls actually scored |

   List each disagreeing call with the criterion applied and the supporting
   turn or timestamp.
6. **The fluent-but-wrong check.** Include a call that sounds good and is
   materially wrong. Show which criterion catches it. None does: the rubric
   has a gap; say so.
7. **Decide with the supervisor.** Compare agreement with their threshold.
   Publish only when asked. Scoring every call afterwards is a
   [disposition](../dispositions/SKILL.md) pinned to the published judge.

## Acceptance check

On held-out calls the report gives false passes, false failures and the real
sample size; a fluent but materially wrong call is caught by a named
criterion; and the supervisor's threshold was obtained before the grader was
called ready.

## Confirm before

Every run (it bills), publishing a judge version, and applying verdicts as
tags on production calls.

## Refusals and limits

- Agreement on the tuning set is not accuracy. Report only held-out numbers.
- A handful of compared calls is a spot check. State the count every time.

## Do not

- Tune on the held-out set, or re-split after seeing results.
- Report one overall accuracy that hides the false passes.
- Annotate a verdict you have not checked against the call.
- Call a local script's labels a platform evaluation.
