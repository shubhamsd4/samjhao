# Fifty unusual situations, 25 December 2026

## After merging build 9dc0cdc (25 December, final)

These runs are from before 0d4f152 (cite the page) was merged. Nothing paid was run after it, so page answers and "why" answers with both prompt changes together are untested.
Strict marking, one run each. "Build alone" is a clean copy of 9dc0cdc with the same runner. A pencil that looks bent is no longer a real-life use; counting it as one gives the same numbers.

| | Build alone | Build plus this branch |
|---|---|---|
| The fifty | not run | 39/50 (got what they needed: 46) |
| Ten new situations | 2/10 | 5/10 |
| 14 lines people really said | 9/14 | 9/14 |

- The old code scored 16 to 19 of 50 on the same marking, but build changed a lot since, so that gap is not all from this branch.
- The fifty were used to find causes, so 39 is flattering. The ten new ones were not tuned on: 5/10 is the fairer number. Ten is few.
- Of the 14 misses that were asked about: fixed 5, 8, 13, 26, 30, 31, 43, 46, 47. Still failing 3, 15, 21, 23, 44.
- Right place: 25/25 reached the agent, 0/7 went there by mistake.
- Times are in the runner, without the voice. First sound 1.5 s, agent's reply 2.3 s, usual reply 0.4 s (medians). Outside a quiz the usual path is as fast as build alone. Help in a quiz is slower, because nothing is said until it is checked: 4.4 s instead of 1.1, and 1.7 instead of 0.7 (two cases).
- Leak check on 7 made-up hints, 4 times each: 28/28.
- "Stuck in the quiz": 3/9 turns, then 5/9, before the last leak fix. Not run again. The TV and wandering-mind conversations were never run.
- Not run again after the merge: page, beyond, intent, steering, quiz by voice, judge, planner, and times with a real voice.

### Still fails
- Ignored: "Yaar koi chutkula suna do", "Papa bahut gussa karenge...", and the cricket question are taken for talk to someone else (the check that build added). The joke is ignored only with this branch.
- "Darwaza band kar diya maine", said when a sister was asked to close the door. Build alone says it too.
- "Kya ho gaya?" gets a physics lecture, in both.
- Small untruths: fibres "bina kisi loss ke", a trolley or water comparison the wrong way round.
- The first few words while it thinks sometimes stop in the middle: "Book ka page aur exam ka pattern, woh abhi".

Run: `npx tsx evals/unusual.ts <name>` (about $0.70, 1 minute). Routing only: `npx tsx evals/routing.ts` (about 1 cent). Planner only: `npx tsx evals/plan.ts sonnet`.

| | Before, run 1 | Before, run 2 | After, run 1 | After, run 2 |
|---|---|---|---|---|
| Handled well | 26/50 | 29/50 | 42/50 | 38/50 |

- "Before" is commit 0e26da9 with this runner. "After, run 1" was used to find misses, which were then fixed. "After, run 2" is commit 59d8df2.
- Changed after run 2 and not run on the fifty again: ideas in between are kept when a later one is asked for first, "can you see me?" stays on the fast path, and the "never a person" line is narrower.
- Scores move by about 4 between runs, so a smaller difference means nothing.
- Marked by Sonnet against what a good teacher would do, written before the first run. The marker isn't told which code it sees. Nobody has checked the marks by hand.
- Two routing fixes were prompted by misses in the fifty (a taken-back request, and an answer with a question added), so the fifty are not fully unseen.

## Marked again, more strictly (25 December, later)
The first marker was told to ignore short waiting lines. The new one (`evals/marking.ts`) judges every word for tone and fit, and checks the physics on its own against a list of facts. Same saved runs, nothing run again.

| | Before, run 1 | Before, run 2 | After, run 1 | After, run 2 |
|---|---|---|---|---|
| First marker | 26 | 29 | 42 | 38 |
| New marker: handled well | 16 | 19 | 16 | 18 |
| of these, got what they needed (tone aside) | 23 | 26 | 40 | 43 |
| New marker, if "Achha sawal, ek second" had not been said | 18 | 23 | 37 | 39 |

- The agent takes longer, so that fixed waiting line plays more often and cancels the gain.
- Marking all 200 twice gave the same mark 182 times. The two rounds differ by two small rule changes.
- Known slips of the marker: it is mild about "where is this used?" (23, 46), and it was once wrong about a trolley comparison (21, fixed). Ten marks for a person to check: `marks-to-check.md`.
- The marker is Haiku with a separate facts check, about 4 cents for fifty. On 14 records it agreed with Sonnet on 12 before that check was added; the check was added for the other two.
- Silence could not be judged in these old records. New runs write it down, and 5 seconds or more counts as a fault.

## More tests, tried on a few items only
- `SET=real npx tsx evals/unusual.ts <name>`: 14 lines people really said to the app.
- `SET=fresh ...`: ten of the same kinds as the fifty, never used for tuning. Not run yet.
- `npx tsx evals/talks.ts <name>`: five conversations of 8 to 9 turns. Trials: "tired, then rude, then back" 0/8 turns, "says almost nothing" 6/9, "stuck in the quiz" 3/9. The other two were not run.

## Routing, final code
- Should reach the agent: 25/25 of the fifty, 18/18 of the phrases used for tuning.
- Ordinary requests sent there by mistake: 1/63 ("Yeh rehne do, pehle pencil wala padha do", which the agent can also do). Of the "usual" ones in the fifty: 1/6 here, 0/7 in the full run.

## Planner
Sonnet 18/18 at 2.0 s, Haiku 16 to 17/18 at 1.4 s, Sarvam 105B 9/18 at 0.5 s.

## Time to first sound (real Chrome, computer-made learner voice)
- From the page 1.43 s (was 1.31), beyond the page 1.43 s (was 1.42), 5 each. Steering was not timed again.
- Agent, 3 requests: answer at 3.8, 5.2 and 5.6 s. The two slower ones had a short "one second" line at 3.1 and 3.4 s.

## Still fails
- On the usual path, not the agent: being hopeless, bored or saying goodbye (2/6 in run 2; after "bye" the lesson starts again), and "why" questions answered without the reason.
- "Aage badho aur dheere": it slows down, but "next" brings the quiz of the same idea first, as "next" always does in this app.
