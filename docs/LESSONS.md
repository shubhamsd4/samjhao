# How a lesson works

[Back to the README](../README.md)

## What happens in a lesson

1. The ideas appear one by one while the lesson is written.
2. Each idea is explained on the real page, with the part being talked about lit up. Made slides are sand coloured and say they aren't from your file.
3. Interrupt with any question. The answer shows the page it came from, or says it isn't from the source. Then the lesson returns to the same sentence.
4. One quiz question, by voice or tap. After a wrong answer the idea is taught another way.
5. You explain it back in your own words.

A lesson is as long as it needs to be, from one idea to eight. There are three ways to learn: **Full** goes step by step, **Quick** is one or two slides, and **Exam** is like a test. With a PDF you can also read it yourself. The ready lessons follow the way you picked, and you can change it during the lesson. Or just say it: "make it shorter", "go deeper", "only the formula and one example".

Speak to the chat box instead of typing: up to 28 seconds is written down as you meant it, with no "um" and only the corrected version, in the script of the chosen language. You can change it before you send it.

Anyone can teach: record (more than 28 seconds) or add a voice note of up to 10 minutes, in any of the languages, and say whose voice it is. It becomes a lesson that teaches only what that person said and names them. Open its link to be taught in another language. Their voice is not copied.

The teacher stands beside the lesson: they point at the picture, listen when you speak, think, are glad about a right answer and kind about a wrong one. Their lips follow the voice itself, in the browser, in any language and at no cost.

With the camera on, the tutor also sees you. Every three seconds a quick, cheap look sorts what kind of moment it is; only when something lasts does the tutor look closer and maybe say something: a raised hand, a page with a wrong step, a doubt, your attention wandering. It stays quiet while you write. What helped you in at least three moments across two lessons is remembered, and you can delete it. It is off until you turn it on.

Every lesson is pitched at the person: how much they know of the subject, their age and what they want it for. The question itself often tells; when it doesn't, the teacher asks one or two short questions while the lesson is being written, and writes it anew if the answers call for it. During the lesson, "this is too basic" changes what comes next. Someone nobody knows anything about is taken for a capable adult, never for a child.

What someone knows is kept subject by subject: their level, what is clear to them and what isn't yet. It holds only what they said or showed, and they can see it, put it right and delete it under "What I know about you". The teacher's own guess about level and age stays on the server and is never shown or sent out. Someone who is logged in is called by their first name; their email is never given to a model.

At most once in a lesson it may offer something small and safe to try at home. Say "skip" to leave it, or ask for one: "ghar pe kya try kar sakte hain".

You can say: "ruko", "aage badho", "phir se bolo", "dheere bolo", "asli page dikhao", "iska diagram banao". Typing works too.

### When it is not a question

- "Hi", "asdfgh" or "book a cab" on the start page gets an answer in the teacher's voice. No lesson is made and no free lesson is used (`server/door.ts`).
- In a lesson, swearing, flirting and unsafe requests get one calm sentence. The third time, the lesson waits (`server/guard.ts`). Someone who swears because they are stuck gets help.
- Someone in danger or distress: the lesson stops and shows who to call, such as Tele-MANAS 14416, Childline 1098 or 112. The numbers come from `shared/help.ts`, never from a model. On the start page this comes before the request to log in.
- Sarvam Prism takes the first look. The body, crime, poison or war as a subject are taught.
