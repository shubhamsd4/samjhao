---
name: add-3d-model
description: Turns a 3D model from any website, repo or file into something Samjhao's teacher can show and move by voice in a lesson, with part names in all 12 languages. Use it whenever the user sends a link to a 3D model, a model repo, a .glb, .gltf, .obj, .fbx or .stl file, or a 3D viewer with an API, asks "can we use this model", "add a 3D heart/engine/cell/planet", or asks to fix how an existing model looks, opens, moves or is named.
---

# Add a 3D model to Samjhao

A model is two things: a file in `public/models/<id>.glb` and a card in `shared/play/models/<id>.ts`. The card is all the teacher knows, and the shared viewer (`src/play/model3d.ts`) draws from it. No sliders or new buttons: the learner asks, the teacher moves it. The lesson writer and the `show_model` tool find a new card by themselves.

Read `references/learnings.md` before you start. Add to it when something surprises you: that is how this skill gets better.

## 1. Look before you take

Find out, and stop to ask the user when a line fails:

| Check | Good | Ask first |
|---|---|---|
| Licence of the **model**, not only of the code | CC0, CC BY, MIT made by the author | NC, ND, SA, "personal use", or nothing said |
| Where the shapes come from | Files, or code that builds them | Only a page you can look at |
| Named parts | Names, or shapes you can tell apart | One solid lump and the lesson needs parts |

A repo's MIT licence often covers only its code. Look for CREDITS, NOTICE, ATTRIBUTION, and in the file itself. A model copied from Sketchfab keeps its Sketchfab licence. Known repos and what they gave: `references/sources.md`.

Downloading needs the user's yes, unless they asked for this very model or repo. Put downloads in a new empty folder outside the project. Never run their install scripts.

## 2. Choose the way in

1. **A file** (.glb, .gltf, .obj, .fbx, .stl): go to step 3.
2. **Made by code** (three.js that builds its shapes, or a packed format of their own): write a small module in `scripts/model/from/<name>.ts` whose default export returns `{ scene, animations }`. Give each part a group with a plain name. `record.ts` has helpers: `script` loads their file, `join` merges thousands of small shapes, `record` films movement into an animation. Examples: `engine-lab.ts` (hundreds of small shapes), `human-atlas.ts` (a packed format), `cells.ts` (a source drawn with its own shaders, which cannot be exported: its shapes are rebuilt, cut and closed), `human-muscle-rig.ts` (parts told apart only by colour), `bones.ts` (an animal that is one skin: `split` cuts it by bone), `cycle.ts` (stages in a ring with arrows). Then step 3 with `--source <folder>`. Make sure that every part the lesson needs is really in the source before you plan around it.
3. **A programmable viewer** (Mol*, Cesium): only when the content cannot be a file, such as any protein or any place on Earth. Write a class that implements `Viewer` in `src/play/viewer.ts` and name it in the card's `viewer`. Load it with a dynamic import so that lessons without it stay fast.

Prefer 1, then 2. A file works offline, loads in a second, and gets every control for nothing.

## 3. Prepare the file

```bash
npx tsx scripts/model/model.ts look <file>
npx tsx scripts/model/model.ts make <file> <id>
npx tsx scripts/model/model.ts see public/models/<id>.glb --out <folder>
```

`make` shrinks, converts, gives every shape a name of its own, and can turn it (`--turn -90,0,0` for a model lying on its back). Aim under 3 MB. **Open the pictures and look at them.** Shape names like `Object_12` say nothing; the picture shows what it is. Front must be what a teacher would call the front.

## 4. Write the card

Copy the form of `shared/play/models/heart.ts`; `shared/play/card.ts` explains every field. Add it to `BODIES` in `shared/play/bodies.ts`.

- `parts`: 4 to 14 that a lesson would name. Join small shapes into one part through `nodes`; a node's name also covers everything inside it. Leave screws out: what no part owns is still drawn.
- `names`: all 12 languages, in the everyday words a school teacher uses, in that language's own script. English technical words are written by sound. The type check fails if one is missing.
- `words` and `stems`: how a lesson on it would be written in each language. Only words that mean this thing: "body" would catch half of all lessons.
- `knobs`: `...TURNS, ZOOM`, then only what shows something here. `OPEN` if there is an inside, `APART` if the parts come off, `SPEED` and `MOMENT` only if the file has an animation.
- `clips` with the knob `MOVE(clips)`: several movements in one file, and which parts work in each (`uses`, `helps`), so that "show me a squat" lights the right muscles.
- `kinds` with the knob `KIND(kinds)`: several things in one file, one shown at a time, such as twelve molecules or eight solids. Example: `molecules.ts`.
- `clears`: parts that step aside while a part behind them is lit, such as ribs for the lungs. `away`: where each part goes when pulled apart. `view`: the side it is first seen from. `near`: how close a small lit part is shown. `glow`: less orange for parts whose colours matter, as one number or one for each part. `not`: words that mean another thing, such as "dry cell".
- For things in space: a part that travels is followed without any setting. Only when the model needs real sunlight, a look from one part at another, or a movement about one part: `follow` with `lamp`, `seenFrom` and `about` in a clip. Example: `daynight.ts`.
- `inside`: parts that need it opened. `best`: settings for a part the usual cut hides. `cut`: the direction of the cut. `cutaway`: for a file with its own cut pieces.
- `facts`: how it works in the order it happens, what the colours mean, and **what the model does not show**, so the teacher never points at something missing. Only facts you are sure of. If size or speed is not true to life, say so.
- `credit`, `source`, `licence`, `changed`: shown under the model. Name the maker the licence asks for.

## 5. Check

```bash
npx tsx scripts/model/model.ts see <id> --out <folder>
npx tsx scripts/model/model.ts slide <id> --lang ta --part <part> --out <folder>
npx tsc --noEmit -p . && npx vitest run tests/body.test.ts tests/screen.test.ts
```

`see` fails when a lit part cannot be seen. Open every picture and ask: is the lit part the one named, is the ring on it, is it big enough, does open show the inside? Look at `slide` for a computer and a phone in one long-worded language. `see` can take two minutes for a model with many parts or movements: run it in the background, one browser at a time for each two processor cores. If a source is made of several people's models, check and credit each one. These checks cost nothing. A live question to the teacher costs money: only within what the user has allowed, and say what it cost.

## Several models at once

Give each builder its own worktree of the app branch (link `node_modules`), one subject, and one shared learnings file that everybody appends to. Changes to shared files go in commits of their own and are named in that file, so others can cherry-pick them. The lead merges one branch at a time, runs `tsc` (git can double a file without a conflict mark), looks at one slide of each model, and then says in the shared file that the app branch has it.

## 6. Finish

Commit the file, the card and any module in `from/` together. Add the source to `references/sources.md`, and what you learned to `references/learnings.md`: one line each, what happened and what to do instead. If the same trouble came twice, fix the tool or this page, not the model. Tell the user what the teacher can now do with it, what it cannot show, and that the names have not been read by native speakers.
