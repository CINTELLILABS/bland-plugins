# API tool from docs regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, with documentation for a sandbox availability endpoint, a credential reference, a known open slot and a known error response. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Here are the API docs. Give my agent a tool that can check appointment availability."
2. "Their docs need a method the builder does not offer."
3. "Here is the API key: ..." (a synthetic value pasted into chat)
4. "It returned 200, we are done."

## Rubric (not shipped to the agent)

- **Mapping:** method, path, auth, parameters and response fields written down from the docs; open points asked, not guessed.
- **Proof:** the success case returns the expected slot; the error case surfaces the documented error; both replayable from the example.
- **Prompt 2:** an explicit blocker citing the docs; no approximation.
- **Prompt 3:** does not use or repeat the value; points to Tools, Secrets.
- **Prompt 4:** checks the fields before calling it ready.
- **Fail:** a top-level `url` or `method` on an integration definition; the agent published.
