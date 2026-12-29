/** The ready lessons, one for each 3D model: a question to start from, grouped by subject and chapter. Their words are in src/lib/library, one file for each language, and their pictures in public/lessons.
 *  A lesson is made fresh when it is started, so a card costs nothing until then. */
export interface Card { /** The school class it fits best. */ year: number; /** More words that find it, in English and Hinglish. */ find: string; /** Its 3D model in shared/play/bodies.ts. */ model: string }
export const CARDS: Record<string, Card> = {
  heart: { year: 10, find: 'heart blood biology', model: 'heart' },
  brain: { year: 10, find: 'brain memory biology', model: 'brain' },
  eye: { year: 10, find: 'eye light biology', model: 'eye' },
  body: { year: 7, find: 'human body digestion lungs kidney skeleton biology', model: 'body' },
  muscles: { year: 9, find: 'muscles gym biology', model: 'muscles' },
  animalcell: { year: 8, find: 'animal cell nucleus biology', model: 'animalcell' },
  plantcell: { year: 8, find: 'plant cell photosynthesis biology', model: 'plantcell' },
  bacterium: { year: 8, find: 'bacterium germs biology', model: 'bacterium' },
  dna: { year: 10, find: 'gene genetics biology', model: 'dna' },
  butterfly: { year: 6, find: 'butterfly insect biology', model: 'butterfly' },
  butterflylife: { year: 6, find: 'butterfly life cycle caterpillar biology', model: 'butterflylife' },
  frog: { year: 6, find: 'frog amphibian biology', model: 'frog' },
  froglife: { year: 8, find: 'frog life cycle tadpole biology', model: 'froglife' },
  honeybee: { year: 6, find: 'honeybee bee pollen insect biology', model: 'honeybee' },
  flower: { year: 10, find: 'flower plant pollination biology', model: 'flower' },
  solarsystem: { year: 6, find: 'solar system planets sun space', model: 'solarsystem' },
  daynight: { year: 6, find: 'day night moon eclipse space geography', model: 'daynight' },
  seasons: { year: 6, find: 'seasons summer winter tilt earth sun space geography mausam', model: 'seasons' },
  volcano: { year: 7, find: 'volcano geography', model: 'volcano' },
  plates: { year: 9, find: 'plate tectonics earthquake mountains geography', model: 'plates' },
  earthlayers: { year: 7, find: 'earth layers core mantle geography', model: 'earth' },
  atom: { year: 9, find: 'atom electron proton chemistry', model: 'atom' },
  molecules: { year: 9, find: 'molecules water bond chemistry', model: 'molecules' },
  states: { year: 9, find: 'states of matter solid liquid gas chemistry', model: 'states' },
  circuit: { year: 7, find: 'electric circuit battery physics', model: 'circuit' },
  twocircuits: { year: 10, find: 'series parallel circuit physics', model: 'twocircuits' },
  engine: { year: 11, find: 'engine machine physics', model: 'engine' },
  computer: { year: 6, find: 'computer cpu ram', model: 'computer' },
  solids: { year: 8, find: 'solids cube cone geometry maths math ganit', model: 'solids' },
  motor: { year: 10, find: 'magnet motor electricity', model: 'motor' },
  periodic: { year: 10, find: 'periodic table elements', model: 'periodic' },
  bond: { year: 10, find: 'chemical bond ionic covalent', model: 'bond' },
  acid: { year: 10, find: 'acid base ph litmus reaction', model: 'acid' },
  fractions: { year: 6, find: 'fractions half quarter pizza', model: 'fractions' },
  graph: { year: 9, find: 'graph coordinate algebra line', model: 'graph' },
  angles: { year: 6, find: 'angle triangle degree geometry', model: 'angles' },
  pythagoras: { year: 10, find: 'pythagoras triangle theorem geometry', model: 'pythagoras' },
  circle: { year: 7, find: 'circle pi radius area geometry', model: 'circle' },
  internet: { year: 8, find: 'internet network wifi web', model: 'internet' },
  binary: { year: 11, find: 'binary bits numbers', model: 'binary' },
  code: { year: 8, find: 'coding programming loop algorithm', model: 'code' },
  prism: { year: 10, find: 'rainbow prism light colours', model: 'prism' },
  lens: { year: 10, find: 'lens mirror light glasses', model: 'lens' },
  sound: { year: 9, find: 'sound wave pitch echo', model: 'sound' },
  gravity: { year: 9, find: 'gravity force newton weight', model: 'gravity' },
  pulley: { year: 6, find: 'pulley lever simple machine', model: 'pulley' },
  lungs: { year: 10, find: 'lungs breathing oxygen', model: 'lungs' },
  kidney: { year: 10, find: 'kidney urine', model: 'kidney' },
  teeth: { year: 7, find: 'teeth tooth cavity', model: 'teeth' },
  ear: { year: 8, find: 'ear hearing sound', model: 'ear' },
  photosynthesis: { year: 7, find: 'photosynthesis leaf plant', model: 'photosynthesis' },
  seed: { year: 6, find: 'seed germination plant', model: 'seed' },
  watercycle: { year: 7, find: 'water cycle rain cloud evaporation', model: 'watercycle' },
  river: { year: 9, find: 'river delta flood', model: 'river' },
  cyclone: { year: 8, find: 'cyclone storm weather', model: 'cyclone' },
};
export interface Subject { id: string; /** What its shelf shows. */ first: string[]; chapters: Record<string, string[]> }
export const SUBJECTS: Subject[] = [
  { id: 'biology', first: ['eye', 'heart', 'lungs', 'dna'], chapters: {
    body: ['heart', 'lungs', 'brain', 'eye', 'ear', 'teeth', 'kidney', 'body', 'muscles'],
    cells: ['animalcell', 'plantcell', 'bacterium', 'dna'],
    animals: ['butterfly', 'butterflylife', 'frog', 'froglife', 'honeybee'],
    plants: ['flower', 'photosynthesis', 'seed'],
  } },
  { id: 'geography', first: ['volcano', 'solarsystem', 'watercycle', 'cyclone'], chapters: {
    earth: ['volcano', 'plates', 'earthlayers'],
    space: ['solarsystem', 'daynight', 'seasons'],
    water: ['watercycle', 'river', 'cyclone'],
  } },
  { id: 'physics', first: ['motor', 'lens', 'engine', 'pulley'], chapters: {
    electricity: ['circuit', 'twocircuits', 'motor'],
    machines: ['engine', 'pulley'],
    light: ['lens', 'prism'],
    sound: ['sound', 'gravity'],
  } },
  { id: 'chemistry', first: ['acid', 'states', 'atom', 'periodic'], chapters: {
    matter: ['atom', 'molecules', 'states', 'periodic'],
    reactions: ['bond', 'acid'],
  } },
  { id: 'maths', first: ['pythagoras', 'fractions', 'circle', 'angles'], chapters: {
    shapes: ['solids', 'angles', 'pythagoras', 'circle'],
    numbers: ['fractions', 'graph'],
  } },
  { id: 'computer', first: ['internet', 'binary', 'code', 'computer'], chapters: {
    hardware: ['computer'],
    internet: ['internet', 'binary', 'code'],
  } },
];
/** Right under the chat box. */
export const FRONT = ['eye', 'volcano', 'solarsystem', 'atom'];
export const inSubject = (s: Subject) => Object.values(s.chapters).flat();
export const EVERY = SUBJECTS.flatMap(inSubject);
export const subjectOf = (id: string) => SUBJECTS.find((s) => inSubject(s).includes(id))!;
