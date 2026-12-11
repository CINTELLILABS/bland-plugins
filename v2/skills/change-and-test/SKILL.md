---
name: change-and-test
description: Use when someone asks for a change to a live agent and a way to try it before it ships ("change how the agent confirms the caller's details and give me a way to test it", "make a development version I can try", "give me a diff and a test script", "which scenario should I run to see the change"). Makes the smallest edit on a branch, returns the version, the diff, a caller script for the changed path and a control path, and shows production still runs the earlier version.
---

# Change an agent and return a test

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

The deliverable is a development change someone else can try, not a shipped
change. Editing belongs to [v2-maintenance](../v2-maintenance/SKILL.md);
branches belong to [agent-environments](../agent-environments/SKILL.md). No
fetch scripts or route searches.

## Collect first

The agent, the behavior to change, and what the caller should hear instead.
One clarifying question when the request has two readings; then proceed.

## Workflow

Budget: the base reads, one branch, one save, test turns, one pin read.

1. **Base.** Read the production pin and the full snapshot of the version to
   change. Keep the base JSON and its version in workspace files.
2. **Record production.** Read `/v2/agents/<agentId>/environments` and note
   the production and staging versions.
3. **Branch.** `create_agent_branch` with a name that says what it changes.
4. **Smallest edit.** Patch only the prompts, steps or edges the request
   needs, by stable id. Save with `save_agent_version` and the `branchId`.
5. **Diff.** List each changed field, before and after. Nothing else moved.
6. **Test both paths** with the selector `branch:<name>`
   ([pathway chat API](../v2-testing/references/probes.md#pathway-chat-api-turn-by-turn-from-an-external-driver)):
   - a script that reaches the edited step;
   - a control that takes a neighboring path and must behave as before.
   Tools run for real in a chat: classify them first, use a synthetic caller.
7. **Check production again.** Same read as step 2; the pins are unchanged.
8. **Reply in the thread** with:

```text
Version: <branch name and version>
Change: <field by field, before and after>
Try it: <how to run it on the branch>
Caller script (changed path): <turns> -> expect <outcome>
Caller script (control): <turns> -> expect <unchanged outcome>
Production: still on <version>
Not tested: <audio, write-side tools, gated lanes>
```

## Acceptance check

A script that reaches the edited branch and a control that takes a
neighboring one each ran on the intended version, with what the agent said
and which tool it called recorded. The production route still points to its
original version.

## Confirm before

The save. Merge, publish and promote are not part of this; each is its own
confirmed step in agent-environments.

## Refusals and limits

- A phone number answers through the production pin, or the staging pin when
  staging-attached. A branch cannot be dialed; offer the chat test, or a
  staging publish as a separate confirmed step.
- A text test does not prove how it sounds.
- `STALE_HEAD` on save: fetch again and reconcile. Never drop the fence.

## Do not

- Edit trunk for a "let me try it" request.
- Rebuild the agent to make one change.
- Say "ready" without both test paths and the production check.
