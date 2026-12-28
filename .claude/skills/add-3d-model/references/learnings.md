# What adding models has taught us

One line each: what happened, then what to do.

- The heart's pulmonary valve was cut away just when the teacher lit it, and its name pointed at another valve. Run `see <id>`; give such a part a `best` view.
- Two light parts look alike when lit. Judge the picture, not the check: the lit part must be clearly orange.
- Shapes with a common middle (the Earth's layers) are laid in a row by APART and show as flat rings when cut. Nothing to do.
- A chain of equal links sent each link back to its start, so it flew through the engine in one frame. In `record`, give each frame the place of the next equal link.
- The .js files of old three.js versions cannot go to our exporter as they are. `join` copies their shapes.
- Thousands of small shapes or hundreds of moving pieces make a file large and slow. Join by material, record 24 to 72 frames, and leave out movement nobody sees.
- A body with 2,234 parts had no lungs, only the pipes inside them. Look for every organ before planning; another file of the same source had them, and shared ribs gave the fit.
- A skin that bends needs its points measured in the pose, not at rest. The viewer does that; pick the angle from which most of the part shows.
- Heavy file: `make` rounds and packs (engine 8.5 MB to 1.6 MB, same picture) and smooths hard edges when it must. Do not remake `heart.glb`: `heart3d.ts` cannot read packed files.
- Two faces at the same depth flicker as dots. Move one by a hair in the `from/` module. For nested layers, cut and close the shapes there (`halve`, `cut`, `face`) instead of using the viewer's cut.
- Shapes that no part owns move as one lump when pulled apart. Give every big shape a part.
- Depth without shadows looks flat. Darken the ground with vertex colours where things stand (`ground` in cells.ts).
- Small moving things of many colours: `paint` in record.ts makes them one mesh.
- One repo held seven CC BY models and one that forbids changes. Judge licences file by file, in the file's own data and on its page.
- Insects are frightening close up. Give their parts a `best` zoom of 60 to 90.
- Common words catch the wrong lesson: "cell" is also a battery. Use `not`, words that must come together ("life butterfly"), and put general cards last in BODIES. Test both sides.
- A name tag must not cover its part. The screen handles it, but look at the phone picture in Malayalam or Tamil.
- After a merge git had every method of model3d.ts twice, with no conflict mark, and the tests passed. Run `tsc`.
- Parts that travel, such as planets, left the picture as soon as they were lit, because a part's middle was measured once. `follow: true` in the card makes the camera go along. Then take pictures of a small part while it moves: others pass in front of it, so list them in `clears`.
- Something flat and wide looked tiny, because the ball around it had to fit. With `follow` the outer circle is fitted instead.
- "ग्रह" as a stem also catches "ग्रहण" (eclipse), so short words go into `words`, which must match whole.
- Shapes that a school book draws with a ruler (atom, circuit, solids, DNA) are quicker and clearer made by code than searched for: `scripts/model/from/shapes.ts` has balls, sticks and tubes. No licence to follow either.
- Look at each picture as a pupil would. In the first circuit electrons floated in the gap of the open switch, which teaches the opposite of what is meant; every check had passed.
- `lamp` makes one part the only light. Its shadows are on only in movements with `shadows: true`: with the sizes of a drawing, the shadow of the Earth fell on every full moon.
- A thing seen from another one (`seenFrom`, the Moon from the Earth) must have empty space between them: its orbit went through the Earth's axis in the picture, so `clears` takes that away.
- "atom" and "molecule" are nearly the same word in Indian languages and swap places: अणु is a molecule in Hindi, अणू an atom in Marathi, అణువు a molecule in Telugu, அணு an atom in Tamil. Look up both words in each language.
- உருளை is a cylinder and the beginning of a potato, 'फुल' of a butterfly in Marathi: test the words that only begin alike.
- Parts that only exist in one movement (lava, a sea) are scaled to almost nothing at rest and held at full size in that movement; `best: { lava: { move: 1 } }` starts it when the part is lit. Leave them where they will be, so that the frame already has room for them.
- `tests/split.test.ts` counts timer ticks and fails when pictures are taken at the same time: run it again alone before looking for a fault.
