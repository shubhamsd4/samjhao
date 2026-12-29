# Tests and traces

[Back to the README](../README.md)

## Tests

```bash
npm test                              # unit tests and simulated lessons, free
npx tsx evals/reply.ts                # answers, intent, quiz (paid)
npx tsx evals/door.ts                 # what is a topic and what is not, 230 cases (paid, about $0.05)
npx tsx evals/door-says.ts            # what the teacher answers when it is not (paid, about $0.05)
npx tsx evals/react.ts                # reacts to what learners really say back (paid, about $0.02)
npx tsx evals/teach.ts <lesson> 2     # re-teaches one idea with drawings and times it (paid, about $0.10)
npx tsx evals/look.ts                 # when the camera makes the tutor speak or stay quiet, on drawn pictures (paid, about $0.20)
npx tsx evals/watch.ts                # what the quick glance makes of each drawn picture (paid, about $0.02)
npx tsx evals/people.ts               # the same on photo-like pictures of invented people (paid, about $0.05)
npx tsx evals/guard.ts                # rude, unsafe and in-danger messages, and what only sounds like it (paid, about $0.55)
npx tsx evals/read.ts                 # reads a page, finds the first wrong step, asks without giving it away (paid, about $0.25)
npx tsx evals/closer.ts               # the teacher looks through the camera when a question needs it (paid, about $0.05)
npx tsx evals/home.ts                 # things to try at home are safe and useful (paid, about $0.20)
npx tsx e2e/eyes.ts <url>             # the camera in Chrome, on a fake camera (one paid look)
npx tsx e2e/phone.ts <url>            # how soon a learner on their phone is called back, free
npx tsx e2e/page.ts <url> [phone]     # the learner solves on paper under the camera (about $0.03)
npx tsx e2e/home.ts <url>             # trying something at home in Chrome, free
npx tsx e2e/face.ts <out>              # the teacher at every moment, all five, at six sizes, free and without a server
npx tsx evals/lips.ts                 # teaches the mouths from speech already saved, free
npx tsx e2e/look.ts <url> <lesson> out # pictures of slide, drawing, quiz and answer, on a silent microphone
npx tsx e2e/sidebar.ts <url> <out>    # the side bar, addresses, keyboard and phone layout, free
npx tsx e2e/clip.ts <url> <video lesson> <out> # the video clip fills its space at four sizes, free
npx tsx evals/note.ts en              # a Marathi voice note taught in English, nothing added (paid, about $0.25, ffmpeg)
npx tsx evals/dictate.ts               # a question with a correction, said in all 12 languages (paid, about ₹3)
npx tsx e2e/dictate.ts <url> <out> <speech.wav>   # speaking to the chat box: slow net, failures, silence, free
npx tsx e2e/note.ts <url> <out>       # records, names, sends and opens the link in Chrome, free (add `real` for a paid run)
npx tsx evals/judge.ts                # marking explanations (paid)
npx tsx evals/voice.ts                # speaking and hearing in 12 languages (paid, app running, ffmpeg)
npx tsx evals/lesson.ts light sky:en  # builds and checks lessons (paid, about $0.40 each)
npx tsx evals/diagrams.ts             # Claude against Sarvam on five diagrams (paid)
npx tsx e2e/run.ts pdf                # a real lesson in Chrome (paid)
npx tsx e2e/edges.ts <lesson id>      # awkward cases in Chrome
```

Estimated spending is logged in `.data/spend.jsonl`.

With `LANGSMITH_API_KEY` in `.env.local`, every request is also a trace in LangSmith, and one lesson is one thread. Without `LANGSMITH_WORDS=yes` only names, times, tokens and costs are sent. With it, spoken words, prompts and answers go too, except what is remembered about the learner. Camera pictures and sound are never sent. Deleting a memory or a lesson in the app doesn't delete its traces in LangSmith.

If a reply seems lost, look in `.data/turns.jsonl`. It lists what was heard and what the tutor did about it. It stays on this computer.
