---
name: api-tool-from-docs
description: Use when someone hands over API documentation and wants the agent to use it ("here are the API docs, give my agent a tool that can check appointment availability", "build a tool from this OpenAPI spec", "wire the agent to their scheduling API", "their docs say PATCH but I cannot pick it"). Maps one documented endpoint to one development tool, proves a success case and an error case against a sandbox, and returns the definition with a runnable example or a named blocker.
---

# Build a tool from API documentation

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

One customer action, one documented endpoint, one tool, proven before it is
called ready. The definition format, attach modes and the run route belong to
[tool-library](../tool-library/SKILL.md). No fetch scripts or route searches.

## Collect first

- The endpoint documentation: a link, a file, or pasted text.
- The agent action in plain words ("check availability for a service on a date").
- A sandbox base URL. Never the production host for a first build.
- A credential reference. The user enters the value on Tools, Secrets; it is
  never typed into chat.
- A known test record: an input that succeeds, and one that fails.

## Workflow

Budget: one search, one create, two runs, one attach save, one test turn.

1. **Read the docs for one endpoint.** Write down the method, the path, the
   auth scheme, each parameter with its type and whether it is required, and
   the response fields the agent needs. Anything the docs leave open is a
   question for the customer, not a guess.
2. **Check for a blocker.** A method, auth scheme or body format the tool
   definition cannot express is a blocker. Report it with the line of the
   docs that requires it and stop. A custom code tool is an option only when
   the user agrees to it
   ([custom code tools](../tool-library/references/workflows.md#custom-code-tools)).
3. **Reuse or create.** Search first, then create the tool with the secret
   referenced by id ("create and prove a tool" in tool-library). Mind
   [the HTTP-0 trap](../v2-runtime/references/tool-library.md#the-http-0-trap):
   a definition can save cleanly and still fail every call.
4. **Prove success.** Run it with the known good input. Compare the result
   with the documented response.
5. **Prove the error.** Run it with the failing input. The tool must surface
   the error as the docs describe, not an empty success.
6. **Attach in development** and drive one test-chat turn that makes the
   agent call it.
7. **Return** the tool id, the definition, both requests as a runnable
   example, both results, and every open question.

## Acceptance check

Against a sandbox with a known open slot and a known error response: the tool
calls the documented endpoint, returns the expected slot and exposes the
error accurately. A reviewer can replay both requests from the example. An
unsupported method gets an explicit blocker.

## Confirm before

Every run: it is a real request. A run that writes, books or sends needs its
own confirm that names the record.

## Refusals and limits

- `oauth_path_not_allowed`: say "this connection cannot reach tools; do it
  on /dashboard/tools" and stop.
- Docs still changing: build to the documented version and list what is
  pending. Do not build to a rumor.

## Do not

- Put a credential in the definition, the example or chat.
- Call the tool ready on a 200. Check the fields.
- Build several endpoints into one tool.
- Publish or promote the agent; this ends at a proven development tool.
