// Build verification tool (not part of the game). Run: node output/developer/tools/class-sweep.mjs
// Task 43 regression sweep for the ".box" bug class: a state class that the code sets at run time shares its name with
// a layout class, so the element picks up layout rules meant for other elements.
//
// Layout class: a class that is the whole last compound of a style.css selector (".box", not ".popup.shown" or
//   ".chart svg") in a rule that sets a layout property (position, offsets, size, display, flex/grid, margin,
//   padding, overflow, float, transform, inset).
// Run-time classes: every classList.add/toggle/remove in game.js and map.js; every `className =` site (each resolved
//   below to its element and its possible values); every interpolated (state) class value in game.js/map.js HTML
//   templates. A template's static tokens (chip, tag, stripe, lap …) are the created element's own component classes,
//   like the classes in index.html, so they are not state classes.
// A run-time class is excused only when the target element already carries that class in index.html (it is the
//   element's own layout class being re-set). Exits 1 on any clash or on an unresolved `className =` site.
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
const html = read('index.html');
const LAYOUT = /(^|;)\s*(position|left|top|right|bottom|width|height|min-width|max-width|min-height|max-height|display|flex|flex-[a-z]+|grid[a-z-]*|margin[a-z-]*|padding[a-z-]*|overflow|float|transform|inset)\s*:/;

const layout = new Map();
for (const m of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
  if (!LAYOUT.test(`;${m[2]}`)) continue;
  for (const sel of m[1].split(',').map((x) => x.trim())) {
    const last = sel.split(/[\s>+~]+/).pop();
    const bare = /^\.([A-Za-z][\w-]*)(:[\w-]+(\([^)]*\))?)*$/.exec(last);
    if (bare) layout.set(bare[1], [...(layout.get(bare[1]) || []), sel]);
  }
}
// Static classes of each element id in index.html.
const staticClasses = {};
for (const m of html.matchAll(/<[a-z]+[^>]*\bid="([^"]+)"[^>]*>/g)) {
  const c = /\bclass="([^"]*)"/.exec(m[0]);
  staticClasses[m[1]] = c ? c[1].split(/\s+/) : [];
}

// Every `className =` site, resolved by hand to its element id and possible values (checked against the source count).
const CLASSNAME_SITES = [
  { file: 'game.js', match: 'banner.className = `box b-flag', id: 'flag-banner', values: ['box', 'b-flag', 'green', 'sc', 'vsc'] },
  { file: 'game.js', match: 'suffix.className = flag.toLowerCase()', id: 'map-flag', values: ['green', 'sc', 'vsc'] },
  { file: 'game.js', match: "$('wear-fill').className = st.level", id: 'wear-fill', values: ['green', 'amber', 'red'] },
  { file: 'game.js', match: "wearText.className = 'puncture'", id: 'wear-text', values: ['puncture'] },
  { file: 'game.js', match: 'wearText.className = st.level', id: 'wear-text', values: ['green', 'amber', 'red'] },
  { file: 'game.js', match: "$('overlay-neutral').className = `overlay", id: 'overlay-neutral', values: ['overlay', 'sc', 'vsc'] },
  { file: 'game.js', match: "$('overlay-retired').className = 'overlay retired'", id: 'overlay-retired', values: ['overlay', 'retired'] },
  { file: 'game.js', match: "$('radio-speaker').className = `speaker", id: 'radio-speaker', values: ['speaker', 'ENGINEER', 'DRIVER'] },
  { file: 'game.js', match: "banner.className = score.targetMet ? 'met' : 'missed'", id: 'result-banner', values: ['met', 'missed'] },
  { file: 'game.js', match: "$('strategy-chart').className = 'chart'", id: 'strategy-chart', values: ['chart'] },
  { file: 'game.js', match: "$('position-chart').className = 'chart'", id: 'position-chart', values: ['chart'] },
];
// classList calls: the element each one targets.
const CLASSLIST_IDS = { box: 'suggestion-text' /* 2b186b8 only (the bug) */, pulse: 'flag-banner', active: 'btn-normal|btn-fast', urgent: 'rule-badge', flash: 'suggestion', 'advise-stop': 'suggestion-text',
  armed: 'btn-box', dimmed: 'screen-race', gated: 'popup', shown: 'popup', leaving: 'popup', sc: 'popup', vsc: 'popup' };

// Values of the variables interpolated into template class attributes.
const TEMPLATE_VARS = [
  [/\bc\b|\bcc\b|compound/, ['soft', 'medium', 'hard']],
  [/arrow\.dir/, ['up', 'down']],
  [/flashes/, ['gain', 'loss']],
  [/cat\.replace/, ['RETIRED', 'PUNCTURE', 'SAFETY-CAR', 'VSC', 'GREEN-FLAG', 'FASTEST-LAP', 'PIT']],
  [/speaker\.replace/, ['ENGINEER', 'DRIVER', 'RACE-INFO']],
  [/\bcls\b/, ['me', 'gain', 'loss']],
];

let failures = 0;
const found = [];
const sites = ['game.js', 'map.js'].reduce((n, f) => n + (read(f).match(/className\s*=/g) || []).length, 0);
if (sites !== CLASSNAME_SITES.length || !CLASSNAME_SITES.every((s) => read(s.file).includes(s.match))) {
  console.log(`FAIL  className sites: ${sites} in the source, ${CLASSNAME_SITES.length} resolved here; update CLASSNAME_SITES`);
  failures += 1;
}
for (const s of CLASSNAME_SITES) for (const v of s.values) found.push({ cls: v, where: `${s.file} className on #${s.id}`, ids: [s.id] });
for (const f of ['game.js', 'map.js']) {
  for (const m of read(f).matchAll(/classList\.(?:add|toggle|remove)\(\s*'([\w-]+)'(?:,\s*'([\w-]+)')?/g)) {
    for (const c of [m[1], m[2]].filter(Boolean)) {
      if (!CLASSLIST_IDS[c]) { console.log(`FAIL  classList '${c}' in ${f} has no target in CLASSLIST_IDS`); failures += 1; continue; }
      found.push({ cls: c, where: `${f} classList on #${CLASSLIST_IDS[c]}`, ids: CLASSLIST_IDS[c].split('|') });
    }
  }
  // Interpolated class values in HTML templates: quoted literals inside ${…}, plus the values of the variables used.
  for (const m of read(f).matchAll(/class="([^"]*)"/g)) {
    for (const expr of [...m[1].matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1])) {
      for (const lit of expr.matchAll(/'([\w -]+)'/g)) for (const c of lit[1].split(/\s+/).filter(Boolean)) found.push({ cls: c, where: `${f} template value`, ids: [] });
      for (const [re, vals] of TEMPLATE_VARS) if (re.test(expr)) for (const c of vals) found.push({ cls: c, where: `${f} template value (${expr.trim().slice(0, 30)})`, ids: [] });
    }
  }
}

const clashes = found.filter((x) => layout.has(x.cls) && !x.ids.some((id) => (staticClasses[id] || []).includes(x.cls)));
const unique = [...new Set(found.map((x) => x.cls))].sort();
console.log(`run-time classes (${unique.length}): ${unique.join(', ')}`);
console.log(`layout classes in style.css (${layout.size}): ${[...layout.keys()].sort().join(', ')}`);
const excused = found.filter((x) => layout.has(x.cls) && !clashes.includes(x));
for (const x of excused) console.log(`ok    .${x.cls} (${x.where}): the element's own class in index.html`);
for (const x of clashes) { console.log(`FAIL  .${x.cls} (${x.where}) is a layout class: ${layout.get(x.cls).join(' | ')}`); failures += 1; }
console.log(failures ? `\n${failures} problem(s).` : '\nPASS  no run-time state class shares a name with a layout class.');
process.exit(failures ? 1 : 0);
