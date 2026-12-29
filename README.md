<div align="center">

# Samjhao

**The teacher who sits next to you.**<br>
Bring a PDF, a YouTube video or a question. Samjhao teaches it to you aloud,<br>
or stays beside you while you read and watch. Stop it any time, just by speaking.

5 teachers · 12 languages · you just talk

### [Try it now](https://samjhao-yzrt.onrender.com)

</div>

| | 📄 Your PDF | ▶️ A YouTube video |
|---|---|---|
| **Teach me**<br>You listen, it leads | [A spoken lesson, with your own page beside it](#teach-me-this-pdf) | [Plays the part that matters, then explains it](#teach-me-this-video) |
| **Help me**<br>You lead, it helps | [Read at your speed and ask about any line](#help-me-while-i-read) | [Just ask, and the video stops by itself](#help-me-while-i-watch) |

# Teach me

You bring the material. A teacher turns it into a lesson and explains it aloud, like someone standing at the board.

### Teach me this PDF

<img src="docs/media/teach-pdf.gif" width="100%" alt="Meera explains the speed of light in air, water and glass. Each number lights up as she says it, and the lines it comes from are lit on the PDF page.">

Each part lights up as the teacher says it. Your own page stays beside it, with the exact lines marked. If something isn't in your PDF, it says so.

### Teach me this video

<img src="docs/media/teach-video.gif" width="100%" alt="Meera plays part of a NASA video, draws the idea, and explains it an easier way when the student says: wait, I didn't get this.">

It plays only the part that matters, then draws the idea. Say "wait, I didn't get this" and it finds an easier way. [Watch the film, 48 seconds](https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/youtube.mp4)

**And it checks that you got it.** It asks a question when there is something to work out. Get it wrong, and it teaches the idea another way. Short on time? Pick **Quick**. Test tomorrow? Pick **Exam**.

# Help me

Sometimes you don't want a lesson. You want to study on your own, with someone to ask.

### Help me while I read

<img src="docs/media/help-pdf.gif" width="100%" alt="A student picks a line in a PDF and asks about it in Marathi. Zoya explains it, draws the light bending, and marks the line in the book.">

Pick any line and ask, here in Marathi. Zoya explains it, draws it, and marks where the answer is in your book. [Watch the film, 55 seconds](https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/read-it-myself.mp4)

### Help me while I watch

<img src="docs/media/help-video.gif" width="100%" alt="A student asks a question in Telugu while a NASA video plays. The video stops by itself, and Rao sir answers with a drawing.">

Start talking and the video stops by itself. Rao sir answers in Telugu, draws it, and tells you when the answer isn't in the video. [Watch the film, 56 seconds](https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/watch-it-myself.mp4)

**Test yourself on what you just covered,** with a quiz or flashcards. Tired of going alone? Say "teach me from here", and the teacher takes over from that page or that second.

# It pays attention to you

### It sees where you went wrong

<img src="docs/media/camera.gif" width="100%" alt="A student holds up a solved equation. Rao sir finds the exact line that is wrong, and checks it again after the student fixes it.">

Hold your paper up to the camera. Rao sir finds the exact line that went wrong, and lets you fix it yourself. He also notices when you drift off to your phone. The camera is off until you turn it on. [Watch the film, 54 seconds](https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/camera.mp4)

<table>
<tr>
<td width="50%" valign="top"><a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/memory.mp4"><img src="docs/media/memory.jpg" alt="Play: the teachers remember what you like"></a><br><b>It remembers you</b><br>Tell Dadi you love cricket. Next time, Kabir teaches projectile motion with a six. You can see and delete what it remembers. <a href="https://cdn.jsdelivr.net/gh/shubhamsd4/samjhao@7f00bc6/docs/media/memory.mp4">Watch the film</a></td>
<td width="50%" valign="top"><a href="https://samjhao-yzrt.onrender.com"><img src="docs/media/heart.gif" alt="A 3D heart races at 170 beats a minute, because someone asked to see it when India needs six off the last ball"></a><br><b>It shows you anything</b><br>No file? Just ask. <i>"Show me my heart when India needs 6 off the last ball."</i> The teacher draws it, or opens a 3D model and moves it while talking.</td>
</tr>
</table>

It fits your level, your age and what you want it for. And someone in distress sees who to call before anything else.

<sub>The clips are from our films, except the PDF lesson, which is the live app. Waits are cut shorter, and the cartoon student has an AI voice.</sub>

[How a lesson works, in detail](docs/LESSONS.md)

## The teachers

| Meera | Kabir | Zoya | Rao sir | Dadi |
|---|---|---|---|---|
| Calm, one small step at a time | Talks like a friend, with a joke | Short and straight to the point | Strict, exact and fair | Teaches through stories |

All five teach in Hinglish, English, हिन्दी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ and ଓଡ଼ିଆ.

<details>
<summary><b>The 3D models</b></summary>

There are 55, with part names in all 12 languages. You move them by asking, like "take the whole engine apart".

| "Take the whole engine apart." | "Sir, electric motor bijli se kaise ghoomti hai?" |
|:---:|:---:|
| ![A car engine floats apart into its pieces while Meera explains](docs/media/engine.gif) | ![Rao sir turns a 3D motor in slow motion and shows where the push is](docs/media/motor.gif) |

![Twelve 3D models: heart, honeybee, Earth, eye, electric motor, bacterium, molecules, solar system, muscles, plant cell, computer and DNA](docs/media/models.jpg)

</details>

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

People can log in with Google to keep their lessons and what the teacher knows about them, on every device. A guest who begins a second lesson is asked to log in, and can carry on without. Without the two keys below, everyone is a guest.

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

**[Bring something to learn](https://samjhao-yzrt.onrender.com)**

</div>
