<div align="center">

# Samjhao

**A teacher you can talk to.**<br>
Give it a PDF, a YouTube link or any question. It teaches aloud, shows you, and stops the moment you speak.

55 3D models · 12 languages · 5 teachers

### [Try it now](https://samjhao-yzrt.onrender.com)

[![Someone asks to see their heart when India needs six off the last ball. The teacher opens a 3D heart and it races at 170 beats a minute.](docs/media/heart.gif)](https://samjhao-yzrt.onrender.com)

*"Show me my heart when India needs 6 off the last ball. Beat at 170 and cut it open."*<br>
<sub>A real lesson in the app. The waits are cut shorter.</sub>

</div>

## Just ask, and it moves

The teacher works the 3D model while talking: opens it, turns it, slows it down, takes a part away, lights up the one being explained. There are no sliders to learn. You say what you want to see.

| "Take the whole engine apart." | "Sir, electric motor bijli se kaise ghoomti hai?" |
|:---:|:---:|
| ![A car engine floats apart into its pieces while Meera explains](docs/media/engine.gif) | ![Rao sir turns a 3D motor in slow motion and shows where the push is](docs/media/motor.gif) |

Every model has its part names in all 12 languages. Here are 12 of the 55:

![Twelve 3D models: heart, honeybee, Earth, eye, electric motor, bacterium, molecules, solar system, muscles, plant cell, computer and DNA](docs/media/models.jpg)

When there is no model for something, the teacher draws it.

## Watch it work

Click a picture to play the film, about a minute each. The cartoon student has an AI voice.

<table>
<tr>
<td width="50%" valign="top"><a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/youtube.mp4"><img src="docs/media/youtube.jpg" alt="Play: a lesson from a YouTube video"></a><br><b>Learn from a video</b><br>Meera plays only the part that matters. Say "wait, I didn't get this" and she finds an easier way.</td>
<td width="50%" valign="top"><a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/camera.mp4"><img src="docs/media/camera.jpg" alt="Play: the teacher checks work on paper"></a><br><b>Show your work</b><br>Hold your paper up. Rao sir finds the exact line that went wrong, and lets you fix it.</td>
</tr>
<tr>
<td valign="top"><a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/read-it-myself.mp4"><img src="docs/media/read-it-myself.jpg" alt="Play: reading a PDF with a teacher beside you, in Marathi"></a><br><b>Read it yourself</b><br>Your PDF, your speed. Pick a line, ask Zoya in Marathi, and she draws it.</td>
<td valign="top"><a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/watch-it-myself.mp4"><img src="docs/media/watch-it-myself.jpg" alt="Play: watching a video with a teacher beside you, in Telugu"></a><br><b>Watch it yourself</b><br>Ask Rao sir in Telugu and the video stops by itself. He says so when the answer isn't in the video.</td>
</tr>
<tr>
<td valign="top"><a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/memory.mp4"><img src="docs/media/memory.jpg" alt="Play: the teachers remember what you like"></a><br><b>They remember you</b><br>Tell Dadi you love cricket. Next time, Kabir teaches projectile motion with a six.</td>
<td valign="top"><a href="https://samjhao-yzrt.onrender.com"><img src="docs/media/lessons.jpg" alt="The page with the ready lessons"></a><br><b>Or start with a ready lesson</b><br>55 of them, sorted by subject and class.</td>
</tr>
</table>

## What makes it a teacher

- **It stops when you speak.** It answers, then goes back to the same sentence.
- **It shows where things come from.** Your real page lights up. Anything that isn't from your file says so.
- **It checks that you got it.** One question, by voice or tap. After a wrong answer it teaches the idea another way.
- **It fits you.** Your level, your age and what you want it for. You can see and delete what it remembers.
- **It keeps you safe.** The camera is off until you turn it on. Someone in distress sees who to call before anything else.

[How a lesson works, in detail](docs/LESSONS.md)

## The teachers

| Meera | Kabir | Zoya | Rao sir | Dadi |
|---|---|---|---|---|
| Calm, one small step at a time | Talks like a friend, with a joke | Short and straight to the point | Strict, exact and fair | Teaches through stories |

All five teach in Hinglish, English, हिन्दी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ and ଓଡ଼ିଆ.

## Under the hood

```mermaid
flowchart LR
  you([You]) <-->|voice, taps, camera| app["Browser<br>slides, 3D models, lip sync"]
  app <-->|live connection| server["Samjhao server<br>Node"]
  server --> sarvam["Sarvam<br>listens, speaks, reads PDFs,<br>understands what you want"]
  server --> claude["Claude<br>writes the lesson,<br>answers, draws"]
  server --> data[("Lessons and<br>what it remembers")]
```

| Job | Model |
|---|---|
| Reading PDFs | Sarvam Document AI |
| Listening, 12 languages | Sarvam Saaras v4 realtime |
| Speaking to the chat box, written down without the "um"s and corrections | Sarvam Dictate |
| Hearing voice notes | Sarvam Saaras v4 |
| Speaking | Sarvam Bulbul v4 flash |
| Understanding what you want | Sarvam Prism |
| Live answers | Claude Haiku 5.5, or Sonnet 5.6 when a request has several parts. Sarvam 105B with `SAMJHAO_FAST=sarvam` or no Anthropic key |
| Marking explanations | Sarvam 105B and Prism, which have to agree |
| A glance through the camera every three seconds | Sarvam Clef |
| Looking closer, reading your page, choosing and checking things to try at home | Claude Sonnet 5.6 |
| Drawing diagrams | Claude Sonnet 5.6 |
| Writing the lesson | Claude Opus 5.6, falling back to Sarvam 105B |

The 3D models and the lips run in your browser.

<details>
<summary><b>Where your data goes</b></summary>

Your PDFs, microphone audio, questions and, while the camera is on, pictures from it go to these services. PDFs, lessons and generated speech are kept in `.data/` on the server; microphone audio and camera pictures are not. A voice note is turned into text and the sound is not kept. YouTube captions are read through an unofficial route that could stop working. YouTube refuses it to most servers; with a `GEMINI_API_KEY`, those videos, and ones without captions, are read through Google's Gemini API instead. Google gets only the video's link.

</details>

## Run it yourself

You need Node 22+, a Sarvam key and an Anthropic key.

```bash
git clone https://github.com/shubhamsd4/samjhao.git
cd samjhao
npm install
cp .env.example .env.local   # add your keys
npm run dev                  # http://localhost:3210
```

`npm test` runs the unit tests and simulated lessons for free. [All tests and traces](docs/TESTING.md)

<details>
<summary><b>Put it online</b></summary>

Run `npm run build`, then `npm start`. It holds an open voice connection, so it needs an ordinary Node server, not serverless functions. [`render.yaml`](render.yaml) sets it up on Render.

Anyone who can open the address can start a lesson without logging in, and spends your keys. `SAMJHAO_BUDGET_USD` is what stops them.

</details>

<details>
<summary><b>Log in with Google</b></summary>

People can log in with Google to keep their lessons and what the teacher knows about them, on every device. A guest whose free lesson is used is asked to log in when they begin another one; they can close that and look around. Without the two keys below, everyone is a guest.

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), make an OAuth client of the type "Web application".
2. Add this redirect address: `http://localhost:3210/api/auth/google/back` (with your own port). Once it is online, add `https://your-address/api/auth/google/back` too, and set `SAMJHAO_URL=https://your-address`.
3. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local` and restart.

</details>

<details>
<summary><b>Choose the models that write and answer</b></summary>

`SAMJHAO_WRITER=sarvam` writes lessons with Sarvam only. Claude Opus 5.6 needs 30-day data retention on your Anthropic account, and requests it declines are retried on another Claude model.

When Claude can't answer, open models on Sarvam's Token Factory do, with the same Sarvam key: Gemma 4 for quick answers and the camera, GLM-5.3 for planning and drawings. `SAMJHAO_FIRST=fast` lets them go first for a job, here the live answers.

</details>

## Thanks to

The 3D models build on open work: [Human Reference Atlas](https://humanatlas.io/3d-reference-library), [BodyParts3D](https://github.com/slorksmo/Human-Atlas) © The Database Center for Life Science, [human-muscle-rig](https://github.com/robin38n/human-muscle-rig) © Robin Neubauer, [Solar System Scope](https://www.solarsystemscope.com/textures/), The Trustees of the Natural History Museum, London, and six Sketchfab artists (zhigulinsky, Fochdog, PolyDavid, M E U, MG990, dhafintaufiqi21), all CC BY 4.0; [Learn Biology](https://github.com/bexonia/learn-biology), [Science](https://github.com/RuHRabin/Science), [PolyAnimal](https://github.com/henry-luo/polyanimal), [Engine Lab](https://github.com/w2576179344/engine-lab) and Solar Wanderer, all MIT. We changed them, and each one shows its credit in the app. The other seven are our own.

The video clips in the films are from NASA.

<div align="center">

Built for the Sarvam Year End Hackathon 2026.

**[Ask it something](https://samjhao-yzrt.onrender.com)**

</div>
