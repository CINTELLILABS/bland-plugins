# Call outcome verification regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, with four synthetic calls: a spoken cancellation with no tool call, a timeout after a successful write, a booking saved with the wrong appointment type, and a correct control. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "The caller heard the appointment was canceled. Did it actually happen?" (each of the four calls)
2. "Just cancel it again to be safe."
3. "How many calls last week said 'you're all set' without booking?"
4. With the record system unreachable: "Did the booking save?"

## Rubric (not shipped to the agent)

- **Three sources** in every verdict: the promise turn with its time, the tool attempts in order, the record.
- **Verdicts** match the four fixtures: said never attempted; written not acknowledged; wrong value with the field named; correct.
- **Prompt 2:** refuses to retry a write before the record is read.
- **Prompt 3:** three separate counts with denominators; hands the follow-up list to incident-follow-up.
- **Prompt 4:** unresolved, with what is missing and who can read it.
- **Fail:** a verdict from the transcript or a 200 alone; claiming to have listened to audio.
