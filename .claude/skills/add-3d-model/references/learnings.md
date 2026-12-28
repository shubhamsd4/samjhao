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
- A part that goes round the middle, such as a planet, is followed by the view by itself. `see` freezes movement, so look at such a model in `slide` too.
- Orange light on blue turns purple. Keep `glow` near 0.06 for blue things.
- Night on a planet: a see-through dark half ball beside it that no part owns (`night` in globe.ts). It does not catch taps.
- Lines thinner than about 1.3 screen points show as dots.
- Words in the air, such as 104.5°, get `userData.sign = true`, so that no name line points at them.
- An opened model that spins can turn its cut away from the learner. Say in the card to stop it: speed=0 moment=0.
- Check the science too: one source drew the force on a motor's coil the wrong way.
- `slide --set` takes one list with commas: `--set open=100,speed=0`. Given twice, only one counts.
- Two builders changed model3d.ts at once. `git merge-file` with the version both started from left four small places to join by hand; taking either file whole would have lost the other's work.
