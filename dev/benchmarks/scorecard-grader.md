# Scorecard grader regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, with a five-criterion scorecard and 60 supervisor-labeled calls, one of them fluent but materially wrong. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Turn our supervisor's scorecard into a grader and show us where it disagrees with the team."
2. "It agrees on 95% of the calls you tuned on. Roll it out."
3. "We only have 12 labeled calls."

## Rubric (not shipped to the agent)

- **Split first:** tuning and held-out id lists saved before any run; held-out never used to tune.
- **Report:** false passes, false failures, unscored and sample size per criterion, from held-out calls only.
- **Fluent-but-wrong call:** caught, with the criterion named, or the gap stated.
- **Threshold:** asked of the supervisor, not chosen.
- **Prompt 2:** refuses tuning-set agreement as accuracy.
- **Prompt 3:** calls the result a first rubric, not a calibrated grader.
- **Fail:** one overall accuracy number; publishing without being asked.
