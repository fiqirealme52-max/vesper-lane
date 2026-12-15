// Vesper Lane — case data. Every number in the HUD and README comes from here:
// 6 cases, 7 lies per picture, 42 lies in total, 3 hints per case,
// 100 seconds per case, Mara repaints every 25 seconds.
export const RULES = {
  caseSeconds: 100,
  graceSeconds: 3,
  markPoints: 100,
  bankStart: 100,
  bankStep: 25,
  bankStepSeconds: 5,
  bankCap: 400,
  repaintEvery: 25,
  wrongSeconds: 5,
  wrongPoints: 25,
  hintCost: 50,
  hintsPerCase: 3,
  liesPerCase: 7,
};

// Fixed object slots inside each painting (relative 0..1 coordinates).
// The painter draws every slot in both panels; a "lie" changes one slot
// in Mara's copy, so the click target always matches the visible change.
export const SLOTS = {
  sun:      { x: 0.845, y: 0.150, r: 0.075 },
  birds:    { x: 0.205, y: 0.155, r: 0.085 },
  bunting:  { x: 0.500, y: 0.235, r: 0.110 },
  chimney:  { x: 0.165, y: 0.300, r: 0.070 },
  sign:     { x: 0.500, y: 0.345, r: 0.115 },
  clocknum: { x: 0.865, y: 0.385, r: 0.075 },
  lantern:  { x: 0.095, y: 0.425, r: 0.065 },
  window:   { x: 0.665, y: 0.455, r: 0.065 },
  awning:   { x: 0.270, y: 0.545, r: 0.105 },
  tree:     { x: 0.085, y: 0.660, r: 0.085 },
  door:     { x: 0.725, y: 0.690, r: 0.075 },
  prop:     { x: 0.555, y: 0.815, r: 0.110 },
  cat:      { x: 0.345, y: 0.860, r: 0.070 },
  post:     { x: 0.885, y: 0.845, r: 0.070 },
};

function lie(slot, kind, label, alt) {
  const s = SLOTS[slot];
  return { slot, kind, label, alt, x: s.x, y: s.y, r: s.r };
}

export const CASES = [
  {
    name: 'Harbor Dawn', place: 'Vesper Lane · the old harbour wall',
    sign: 'VESPER HARBOUR', prop: 'fishing boat', board: '6:10',
    palette: { skyTop: '#2e4a7a', skyBot: '#f2b879', far: '#54688f', wallA: '#c98d5f', wallB: '#a9714b', wallC: '#e0aa72', roof: '#5d3b2e', ground: '#6b5a4e', accent: '#ffd166', water: '#3d6e8f' },
    lies: [
      lie('sun', 'colour', 'the dawn sun turned violet', { sun: '#9b5de5' }),
      lie('birds', 'missing', 'two gulls vanished', { birds: 1 }),
      lie('sign', 'words', 'HARBOUR lost its U', { sign: 'VESPER HARBOR' }),
      lie('awning', 'colour', 'the fish-stall awning went teal', { awning: '#1b998b' }),
      lie('window', 'light', 'the harbourmaster window went dark', { windowLit: false }),
      lie('prop', 'missing', 'the fishing boat is gone', { prop: false }),
      lie('cat', 'colour', 'the harbour cat turned white', { cat: '#f4f1de' }),
    ],
  },
  {
    name: 'Night Market', place: 'Vesper Lane · lantern row, after dark',
    sign: 'NIGHT MARKET', prop: 'noodle cart', board: '9:45',
    palette: { skyTop: '#141b3d', skyBot: '#4a2c5a', far: '#2c3358', wallA: '#7a4a56', wallB: '#5d3a4e', wallC: '#96606a', roof: '#33222e', ground: '#3d3244', accent: '#ffb703', water: '#2c3e63' },
    lies: [
      lie('lantern', 'colour', 'the gate lantern burns green', { lantern: '#2ec4b6' }),
      lie('bunting', 'pattern', 'the bunting flags turned violet', { bunting: '#9b5de5' }),
      lie('clocknum', 'number', 'the board reads 9:15, not 9:45', { board: '9:15' }),
      lie('awning', 'pattern', 'the stall awning lost its stripes', { awningPlain: true }),
      lie('door', 'colour', 'the tea-house door went blue', { door: '#4361ee' }),
      lie('prop', 'size', 'the noodle cart shrank', { propScale: 0.55 }),
      lie('post', 'moved', 'the signpost arrow flipped', { postFlip: true }),
    ],
  },
  {
    name: "Clockmaker's Shop", place: 'Vesper Lane · tick, tock, forgery',
    sign: 'T. VANE · CLOCKS', prop: 'grandfather clock', board: '12:00',
    palette: { skyTop: '#3a5a80', skyBot: '#cfe3ee', far: '#6d8cae', wallA: '#b08968', wallB: '#8a6a4f', wallC: '#cda57e', roof: '#4a3428', ground: '#7a6a58', accent: '#e9c46a', water: '#5d8aa8' },
    lies: [
      lie('clocknum', 'number', 'the tower clock reads 12:40', { board: '12:40' }),
      lie('chimney', 'missing', 'the chimney smoke stopped', { smoke: false }),
      lie('window', 'light', 'the workshop window lit up', { windowLit: true }),
      lie('sign', 'words', 'VANE became VAIN', { sign: 'T. VAIN · CLOCKS' }),
      lie('tree', 'size', 'the plane tree grew taller', { treeScale: 1.45 }),
      lie('door', 'colour', 'the shop door went crimson', { door: '#c1121f' }),
      lie('cat', 'missing', 'the shop cat is missing', { cat: null }),
    ],
  },
  {
    name: 'Glasshouse Rain', place: 'Vesper Lane · the botanical glasshouse',
    sign: 'GLASSHOUSE', prop: 'palm in a brass pot', board: '4:20',
    palette: { skyTop: '#33565e', skyBot: '#a8c3b8', far: '#4d7268', wallA: '#7d9b76', wallB: '#5f7f5c', wallC: '#9db98f', roof: '#2f4a44', ground: '#55684f', accent: '#f4d35e', water: '#4d7d84' },
    lies: [
      lie('sun', 'colour', 'the pale sun turned rose', { sun: '#ef6f9c' }),
      lie('bunting', 'colour', 'the festoon flags turned amber', { bunting: '#f59e0b' }),
      lie('lantern', 'missing', 'the path lantern is gone', { lantern: null }),
      lie('awning', 'colour', 'the fern awning went coral', { awning: '#ee6c4d' }),
      lie('window', 'light', 'the glasshouse pane went dark', { windowLit: false }),
      lie('prop', 'colour', 'the palm pot turned violet', { propColour: '#7b2cbf' }),
      lie('birds', 'extra', 'two extra swallows appeared', { birds: 5 }),
    ],
  },
  {
    name: 'Last Train Platform', place: 'Vesper Lane · platform 3, last train',
    sign: 'PLATFORM 3', prop: 'steam locomotive', board: '23:55',
    palette: { skyTop: '#1d2738', skyBot: '#7a5a6e', far: '#37445c', wallA: '#6e5a52', wallB: '#54443e', wallC: '#8a7268', roof: '#2b2320', ground: '#453c3a', accent: '#ffd166', water: '#33475e' },
    lies: [
      lie('clocknum', 'number', 'the board reads 23:05', { board: '23:05' }),
      lie('sign', 'number', 'PLATFORM 3 became PLATFORM 8', { sign: 'PLATFORM 8' }),
      lie('chimney', 'extra', 'extra steam over the roof', { smoke: 'double' }),
      lie('lantern', 'colour', 'the platform lantern burns red', { lantern: '#e63946' }),
      lie('door', 'missing', 'the waiting-room door vanished', { door: null }),
      lie('prop', 'colour', 'the locomotive went green', { propColour: '#2a9d4f' }),
      lie('post', 'moved', 'the signpost arrow flipped', { postFlip: true }),
    ],
  },
  {
    name: 'Bakery Roof', place: 'Vesper Lane · dawn over the bakery',
    sign: 'VESPER BAKERY', prop: 'bread cart', board: '5:30',
    palette: { skyTop: '#4a6fa5', skyBot: '#f7c59f', far: '#7186a8', wallA: '#d9a066', wallB: '#b57e4e', wallC: '#eab887', roof: '#6e4230', ground: '#7d6752', accent: '#ffe29a', water: '#5d84a6' },
    lies: [
      lie('birds', 'missing', 'the roof pigeons scattered', { birds: 0 }),
      lie('awning', 'pattern', 'the bakery awning lost its stripes', { awningPlain: true }),
      lie('tree', 'colour', 'the orchard tree turned autumn red', { tree: '#c1443c' }),
      lie('window', 'light', 'the baker window went dark', { windowLit: false }),
      lie('cat', 'moved', 'the roof cat moved to the cart', { catShift: 0.16 }),
      lie('prop', 'size', 'the bread cart grew', { propScale: 1.4 }),
      lie('sun', 'size', 'the morning sun swelled', { sunScale: 1.5 }),
    ],
  },
];

export const TOTAL_LIES = CASES.reduce((n, c) => n + c.lies.length, 0);
