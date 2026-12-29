# Where models come from

| Subject | Repo | Licence of the model | Way in |
|---|---|---|---|
| Heart, organs | humanatlas.io 3D reference library | CC BY 4.0 | .glb |
| Human anatomy | slorksmo/Human-Atlas | CC BY 4.0 (BodyParts3D, DBCLS; the female: HRA) | packed: `atlas.json` + `body-N.bin`: positions float32 x3, normals int16 x3, indices uint32, at the byte offsets given |
| Muscles, movement | robin38n/human-muscle-rig, release files | CC BY 4.0 (Robin Neubauer, from BodyParts3D) | .glb, 8 animations; a muscle is a cell of one colour picture, not a shape |
| Cells, viruses | bexonia/learn-biology | MIT | made by code, one html page for each |
| Animals | henry-luo/polyanimal | MIT, some wings CC BY 4.0: `docs/data/models.json` has the credit | .glb in three sizes, animated; take lod1 or lod2 |
| Plants | henry-luo/polyplant | MIT | made by code, exports .glb |
| Molecules | molstar/molstar | MIT; the data has its own | programmable viewer |
| Physics, chemistry, maths | RuHRabin/Science | MIT, pictures: CREDITS.md in assets | made by code (three.js r128) |
| Engine | w2576179344/engine-lab | MIT | made by code: `scripts/model/from/engine-lab.ts` |
| Computer hardware | brickshow/pc-anatomy | code MIT; **the models come from Sketchfab, each with its own licence** | .glb |
| Planets | hyqzz/Solar-Wanderer | code MIT; pictures: THIRD_PARTY_NOTICES.md; `deimos.jpg` is share-alike, leave it out | made by code |
| Globe | CesiumGS/cesium | Apache 2.0; its maps have terms of their own | programmable viewer |

## What we have made from them

heart (humanatlas.io); body, brain, eye (Human-Atlas); lungs, kidney, teeth, ear (Human-Atlas, with cut and small parts of our own: `public/models/organs-credits.txt`); gravity (our own, with Earth and Moon pictures by Solar System Scope); muscles (human-muscle-rig); animalcell, plantcell, bacterium (learn-biology); butterfly, butterflylife, frog, froglife, honeybee (polyanimal); engine (engine-lab); motor, dna, molecules, solids (RuHRabin/Science); solarsystem, earth, seasons (solar-wanderer, pictures by Solar System Scope); daynight (our own shapes, with the same pictures); computer (pc-anatomy: `public/models/computer-credits.txt` has every maker); flower, atom, states, circuit, twocircuits, volcano, plates, photosynthesis, seed, watercycle, river, cyclone, lens, prism, sound, pulley, periodic, bond, acid, fractions, graph, angles, pythagoras, circle, internet, binary, code (all our own, from `scripts/model/from/`, no source needed).

- pc-anatomy: `ram.glb` is CC BY-NC-ND, so leave it out. `cpu.glb` is one solid shape and does not come apart in layers.
- polyanimal has no birds or mammals yet. polyplant is good for trees, crops, flowers and fruit, not for roots.
- Human-Atlas: the lungs are only in the female file (`atlas-female.json`, `female-9.bin`).
