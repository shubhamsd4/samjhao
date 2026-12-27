# Samjhao

A live voice tutor. Give it PDFs, a YouTube link or any topic. It teaches the main ideas aloud on slides made from the real page or clip, and stops the moment you speak.

## Run it

Needs Node 22+, a Sarvam key and an Anthropic key.

```bash
npm install
cp .env.example .env.local   # add your keys
npm run dev                  # http://localhost:3210
```

For production: `npm run build`, then `npm start`. It holds an open voice connection, so it needs an ordinary Node server, not serverless functions. Anyone who can open the address can start a lesson without logging in, and spends your keys: `SAMJHAO_BUDGET_USD` is what stops them.

### Logging in

People can log in with Google to keep their lessons and what the teacher knows about them, on every device. A guest whose free lesson is used is asked to log in when they begin another one; they can close that and look around. Without the two keys below, everyone is a guest.

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), make an OAuth client of the type "Web application".
2. Add this redirect address: `http://localhost:3210/api/auth/google/back` (with your own port). Once it is online, add `https://your-address/api/auth/google/back` too, and set `SAMJHAO_URL=https://your-address`.
3. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local` and restart.

## What happens in a lesson

1. The ideas appear one by one while the lesson is written.
2. Each idea is explained on the real page, with the part being talked about lit up. Made slides are sand coloured and say they aren't from your file.
3. Interrupt with any question. The answer shows the page it came from, or says it isn't from the source. Then the lesson returns to the same sentence.
4. One quiz question, by voice or tap. After a wrong answer the idea is taught another way.
5. You explain it back in your own words.

Anyone can teach: record or add a voice note of up to 10 minutes, in any of the languages, and say whose voice it is. It becomes a lesson that teaches only what that person said and names them. Open its link to be taught in another language. Their voice is not copied.

The teacher stands beside the lesson: they point at the picture, listen when you speak, think, are glad about a right answer and kind about a wrong one. Their lips follow the voice itself, in the browser, in any language and at no cost.

With the camera on, the tutor also sees you. Every three seconds a quick, cheap look sorts what kind of moment it is; only when something lasts does the tutor look closer and maybe say something: a raised hand, a page with a wrong step, a doubt, your attention wandering. It stays quiet while you write. What helped you in at least three moments across two lessons is remembered, and you can delete it. It is off until you turn it on.

A lesson is as long as it needs to be, from one idea to eight. The planner decides from what was asked, and a length the learner names wins. At any moment they can say “make it shorter”, “go deeper” or “only the formula and one example”, and whatever is left is planned anew.

Every lesson is pitched at the person: how much they know of the subject, their age and what they want it for. The question itself often tells; when it doesn't, the teacher asks one or two short questions while the lesson is being written, and writes it anew if the answers call for it. During the lesson, "this is too basic" changes what comes next. Someone nobody knows anything about is taken for a capable adult, never for a child.

What someone knows is kept subject by subject: their level, what is clear to them and what isn't yet. It holds only what they said or showed, and they can see it, put it right and delete it under "What I know about you". The teacher's own guess about level and age stays on the server and is never shown or sent out. Someone who is logged in is called by their first name; their email is never given to a model.

At most once in a lesson it may offer something small and safe to try at home. Say "skip" to leave it, or ask for one: "ghar pe kya try kar sakte hain".

You can say: "ruko", "aage badho", "phir se bolo", "dheere bolo", "asli page dikhao", "iska diagram banao". Typing works too.

### When it is not a question

- "Hi", "asdfgh" or "book a cab" on the start page gets an answer in the teacher's voice. No lesson is made and no free lesson is used (`server/door.ts`).
- In a lesson, swearing, flirting and unsafe requests get one calm sentence. The third time, the lesson waits (`server/guard.ts`). Someone who swears because they are stuck gets help.
- Someone in danger or distress: the lesson stops and shows who to call, such as Tele-MANAS 14416, Childline 1098 or 112. The numbers come from `shared/help.ts`, never from a model. On the start page this comes before the request to log in.
- Sarvam Prism takes the first look. The body, crime, poison or war as a subject are taught.

## Who does what

| Job | Model |
|---|---|
| Reading PDFs | Sarvam Document AI |
| Listening, 12 languages | Sarvam Saaras v4 realtime |
| Hearing voice notes | Sarvam Saaras v4 |
| Speaking | Sarvam Bulbul v4 flash |
| Understanding what you want | Sarvam Prism |
| Live answers | Claude Haiku 5.5, or Sonnet 5.6 when a request has several parts. Sarvam 105B with `SAMJHAO_FAST=sarvam` or no Anthropic key |
| Marking explanations | Sarvam 105B and Prism, which have to agree |
| A glance through the camera every three seconds | Sarvam Clef |
| Looking closer, reading your page, choosing and checking things to try at home | Claude Sonnet 5.6 |
| Drawing diagrams | Claude Sonnet 5.6 |
| Writing the lesson | Claude Opus 5.6, falling back to Sarvam 105B |

`SAMJHAO_WRITER=sarvam` writes lessons with Sarvam only. Claude Opus 5.6 needs 30-day data retention on your Anthropic account, and requests it declines are retried on another Claude model.

Your PDFs, microphone audio, questions and, while the camera is on, pictures from it go to these services. PDFs, lessons and generated speech are kept in `.data/` on the server; microphone audio and camera pictures are not. A voice note is turned into text and the sound is not kept. YouTube captions are read through an unofficial route that could stop working. YouTube refuses it to most servers; with a `GEMINI_API_KEY`, those videos, and ones without captions, are read through Google's Gemini API instead. Google gets only the video's link.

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
