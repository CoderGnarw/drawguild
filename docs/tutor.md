# The tutor

Inkwell is a set of rules. It runs in the browser, costs nothing, works offline, and always gives the same answer to the same question. The name is set in `lib/config/site.ts`.

## How it answers

1. **It looks for the topic.** `lib/tutor/text.ts` reduces words to their stem and compares them with the keywords in the lesson's `.yaml` file: mistakes, hints, questions. Then come the glossary and the text of the lesson.
2. **It climbs one step at a time.** Every hint has three steps: vague, specific, worked example. After that it names the section to read again. "Just tell me" doesn't skip the ladder.
3. **It admits when it doesn't know,** and points to the forum.

With homework, it uses the learner's own ratings first, then looks for typical mistakes in what they wrote. It can't see pictures, and it says so.

Better answers come from better `keywords`. Think about how a beginner would ask, not what the term is called.

## Rules for every engine

The interface is `TutorEngine` in `lib/tutor/types.ts`. A stub for a local model is in `lib/tutor/llm-stub.ts`. It isn't connected. Whoever builds it keeps these promises:

- **Off by default.** People switch it on themselves.
- **A notice before the first message,** in plain words: what is sent, where to, and who can read it.
- **Nothing is sent before that,** and only what the answer needs.
- **No training** on what learners write or draw.
- **No paid service** as a requirement. A model on the learner's own computer, such as Ollama, comes first.
- **If it isn't available, the rule-based tutor takes over** without an error message.
- **The hint ladder stays.** A model that hands out solutions is a worse teacher.
- **Everything works without a tutor.** It can be switched off in the settings, and no lesson may depend on it.

The content security policy in `next.config.ts` only allows connections to this site. A model at another address needs a deliberate exception there.
