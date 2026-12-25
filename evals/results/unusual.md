# Fifty unusual situations, 25 December 2026

Run: `npx tsx evals/unusual.ts <name>` (about $0.70, 1 minute). Routing only: `npx tsx evals/routing.ts` (about 1 cent). Planner only: `npx tsx evals/plan.ts sonnet`.

| | Before, run 1 | Before, run 2 | After, run 1 | After, run 2 |
|---|---|---|---|---|
| Handled well | 26/50 | 29/50 | 42/50 | 38/50 |

- "Before" is commit 0e26da9 with this runner. "After, run 1" was used to find misses, which were then fixed. "After, run 2" is commit 59d8df2.
- Changed after run 2 and not run on the fifty again: ideas in between are kept when a later one is asked for first, "can you see me?" stays on the fast path, and the "never a person" line is narrower.
- Scores move by about 4 between runs, so a smaller difference means nothing.
- Marked by Sonnet against what a good teacher would do, written before the first run. The marker isn't told which code it sees. Nobody has checked the marks by hand.
- Two routing fixes were prompted by misses in the fifty (a taken-back request, and an answer with a question added), so the fifty are not fully unseen.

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
