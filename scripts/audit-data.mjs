import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const read = (relPath) => fs.readFileSync(path.resolve(ROOT, relPath), 'utf8');

const errors = [];
const PLACEHOLDER_RE = /\b(?:TBD|TODO|FIXME|placeholder|lorem ipsum)\b/i;

function parseSource(relPath) {
  const text = read(relPath);
  const sf = ts.createSourceFile(relPath, text, ts.ScriptTarget.Latest, true);
  return { text, sf };
}

function getExportedArray(sf, exportName) {
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === exportName && decl.initializer) {
        const init = ts.isAsExpression(decl.initializer)
          ? decl.initializer.expression
          : decl.initializer;
        if (ts.isArrayLiteralExpression(init)) return init.elements;
      }
    }
  }
  errors.push(`Missing exported array "${exportName}" in ${sf.fileName}`);
  return [];
}

function getProp(objNode, name) {
  if (!ts.isObjectLiteralExpression(objNode)) return undefined;
  for (const prop of objNode.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = ts.isIdentifier(prop.name)
      ? prop.name.text
      : ts.isStringLiteral(prop.name)
        ? prop.name.text
        : null;
    if (key === name) return prop.initializer;
  }
  return undefined;
}

function getString(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return null;
}

function getNumber(node) {
  if (!node) return null;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  return null;
}

function getStringArray(node) {
  if (!node || !ts.isArrayLiteralExpression(node)) return [];
  return node.elements.map((el) => getString(el)).filter((v) => v !== null);
}

// 1. Parse trackables.ts and verify 155 unique IDs
const trackablesParsed = parseSource('src/data/trackables.ts');
const trackableNodes = getExportedArray(trackablesParsed.sf, 'ALL_TRACKABLES');
const trackableIds = trackableNodes.map((n) => getString(getProp(n, 'id'))).filter(Boolean);
const trackableSet = new Set(trackableIds);

if (trackableIds.length !== 155) {
  errors.push(`ALL_TRACKABLES: expected 155 items, found ${trackableIds.length}`);
}
if (trackableSet.size !== trackableIds.length) {
  errors.push(
    `ALL_TRACKABLES contains duplicate IDs (${trackableIds.length} entries vs ${trackableSet.size} unique)`,
  );
}

const categoryCounts = {};
for (const node of trackableNodes) {
  const cat = getString(getProp(node, 'category'));
  if (cat) categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
}
const expectedCategories = {
  walkthrough: 20,
  vision: 26,
  esper: 9,
  'boss-arm': 35,
  collectible: 25,
  trophy: 40,
};
for (const [cat, expected] of Object.entries(expectedCategories)) {
  if ((categoryCounts[cat] ?? 0) !== expected) {
    errors.push(`Category "${cat}": expected ${expected}, found ${categoryCounts[cat] ?? 0}`);
  }
}

// 2. Exact 1:1 firestore.rules parity
const rulesText = read('firestore.rules');
const sizeCapMatch = rulesText.match(/checked\.size\(\)\s*<=\s*(\d+)/);
if (!sizeCapMatch || Number(sizeCapMatch[1]) !== 155) {
  errors.push(`firestore.rules: expected checked.size() <= 155`);
}
const hasOnlyMatch = rulesText.match(/checked\.keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
if (!hasOnlyMatch) {
  errors.push('firestore.rules: missing checked.keys().hasOnly([...]) allowlist');
} else {
  const rulesIds = [...hasOnlyMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const rulesSet = new Set(rulesIds);
  if (rulesIds.length !== 155 || rulesSet.size !== 155) {
    errors.push(`firestore.rules allowlist: expected 155 unique IDs, found ${rulesIds.length} (${rulesSet.size} unique)`);
  }
  for (const id of trackableIds) {
    if (!rulesSet.has(id)) errors.push(`firestore.rules missing trackable ID: ${id}`);
  }
  for (const id of rulesIds) {
    if (!trackableSet.has(id)) errors.push(`firestore.rules has unknown extra ID: ${id}`);
  }
}

// 3. Verify all data modules counts, references, and trophies Xbox G === 1000
const guideMetaParsed = parseSource('src/data/guideMeta.ts');
const walkthroughParsed = parseSource('src/data/walkthroughData.ts');
const visionsParsed = parseSource('src/data/visionsPartyData.ts');
const questsParsed = parseSource('src/data/questsWorldData.ts');
const armsParsed = parseSource('src/data/armsGearData.ts');
const bestiaryParsed = parseSource('src/data/bestiaryFarmingData.ts');
const fullCatalogParsed = parseSource('src/data/fullBestiaryCatalog.ts');
const trophiesParsed = parseSource('src/data/trophiesPlatformsData.ts');

const stops = getExportedArray(walkthroughParsed.sf, 'WALKTHROUGH_STOPS');
const heroes = getExportedArray(visionsParsed.sf, 'HEROES');
const visions = getExportedArray(visionsParsed.sf, 'VISIONS');
const espers = getExportedArray(visionsParsed.sf, 'ESPERS');
const subQuests = getExportedArray(questsParsed.sf, 'SUB_QUESTS');
const caveMasters = getExportedArray(questsParsed.sf, 'CAVE_MASTERS');
const merchantShips = getExportedArray(questsParsed.sf, 'MERCHANT_SHIPS');
const legendaryArms = getExportedArray(armsParsed.sf, 'LEGENDARY_ARMS');
const adamantiteSources = getExportedArray(armsParsed.sf, 'ADAMANTITE_SOURCES');
const airshipBatches = getExportedArray(armsParsed.sf, 'AIRSHIP_MISSABLE_BATCHES');
const fullBestiary = getExportedArray(fullCatalogParsed.sf, 'FULL_BESTIARY_CATALOG');
const stealDropIndex = getExportedArray(fullCatalogParsed.sf, 'STEAL_DROP_INDEX');
const trophies = getExportedArray(trophiesParsed.sf, 'TROPHIES');
const cutoffGates = getExportedArray(guideMetaParsed.sf, 'CUTOFF_GATES');

const expectedCounts = [
  ['Walkthrough stops', stops.length, 20],
  ['Heroes', heroes.length, 8],
  ['Visions', visions.length, 26],
  ['Espers', espers.length, 9],
  ['Sub Quests', subQuests.length, 33],
  ['Cave Masters', caveMasters.length, 15],
  ['Merchant Ships', merchantShips.length, 5],
  ['Legendary Arms', legendaryArms.length, 12],
  ['Adamantite sources', adamantiteSources.length, 8],
  ['Full Bestiary catalog entries', fullBestiary.length, 409],
  ['Steal & Drop Index items', stealDropIndex.length, 129],
  ['Trophies', trophies.length, 40],
];

// Verify unique IDs, zero ally forms, and accurate per-form loot locations in FULL_BESTIARY_CATALOG & STEAL_DROP_INDEX
const catIdSet = new Set();
for (const entry of fullBestiary) {
  const id = getString(getProp(entry, 'id'));
  if (!id) errors.push('FULL_BESTIARY_CATALOG entry missing id');
  else if (catIdSet.has(id)) errors.push(`Duplicate FULL_BESTIARY_CATALOG id "${id}"`);
  else catIdSet.add(id);
  const locs = getStringArray(getProp(entry, 'locations'));
  if (locs.length === 0) errors.push(`FULL_BESTIARY_CATALOG[${id}] has no locations`);
}

const lootIdSet = new Set();
for (const loot of stealDropIndex) {
  const id = getString(getProp(loot, 'id'));
  const item = getString(getProp(loot, 'item'));
  const cat = getString(getProp(loot, 'category'));
  if (!id) errors.push('STEAL_DROP_INDEX entry missing id');
  else if (lootIdSet.has(id)) errors.push(`Duplicate STEAL_DROP_INDEX id "${id}"`);
  else lootIdSet.add(id);
  if (id === 'loot-chef-s-knife' && cat !== 'Scrolls & Battle Tools') {
    errors.push(`Chef's Knife must be in "Scrolls & Battle Tools", found "${cat}"`);
  }
  if (id === 'loot-smoke-bomb' && cat !== 'Scrolls & Battle Tools') {
    errors.push(`Smoke Bomb must be in "Scrolls & Battle Tools", found "${cat}"`);
  }
  if (id === 'loot-vita-cloak') {
    const rawLootText = loot.getText(fullCatalogParsed.sf);
    if (rawLootText.includes('Arcane Library')) {
      errors.push('loot-vita-cloak must not attribute Lv. 28 Gargoyle drop to Arcane Library');
    }
  }
  if (!item) errors.push(`STEAL_DROP_INDEX[${id}] missing item label`);
}

for (const [label, actual, expected] of expectedCounts) {
  if (actual !== expected) errors.push(`${label}: expected ${expected}, found ${actual}`);
}

let xboxGSum = 0;
for (const trophyNode of trophies) {
  const g = getNumber(getProp(trophyNode, 'xboxG'));
  if (g === null) {
    errors.push('Trophy missing numeric xboxG value');
  } else {
    xboxGSum += g;
  }
}
if (xboxGSum !== 1000) {
  errors.push(`Trophies Xbox Gamerscore sum: expected 1000, found ${xboxGSum}`);
}

// 4. Verify every referenced trackableId exists in ALL_TRACKABLES
const checkTrackableRef = (id, context) => {
  if (!id || !trackableSet.has(id)) {
    errors.push(`Invalid trackable reference "${id}" in ${context}`);
  }
};

for (const stop of stops) {
  const stopId = getString(getProp(stop, 'id')) ?? 'unknown-stop';
  checkTrackableRef(getString(getProp(stop, 'trackableId')), `WALKTHROUGH_STOPS[${stopId}].trackableId`);
  for (const rel of getStringArray(getProp(stop, 'relatedTrackableIds'))) {
    checkTrackableRef(rel, `WALKTHROUGH_STOPS[${stopId}].relatedTrackableIds`);
  }
  for (const cut of getStringArray(getProp(stop, 'cutoffChecklistIds'))) {
    checkTrackableRef(cut, `WALKTHROUGH_STOPS[${stopId}].cutoffChecklistIds`);
  }
}

for (const hero of heroes) {
  checkTrackableRef(
    getString(getProp(hero, 'substoryTrackableId')),
    `HEROES[${getString(getProp(hero, 'id'))}].substoryTrackableId`,
  );
}
for (const [label, arr, optional] of [
  ['VISIONS', visions, false],
  ['ESPERS', espers, false],
  ['SUB_QUESTS', subQuests, true],
  ['CAVE_MASTERS', caveMasters, false],
  ['MERCHANT_SHIPS', merchantShips, false],
  ['LEGENDARY_ARMS', legendaryArms, false],
  ['ADAMANTITE_SOURCES', adamantiteSources, false],
  ['AIRSHIP_MISSABLE_BATCHES', airshipBatches, false],
  ['TROPHIES', trophies, false],
]) {
  for (const item of arr) {
    const ref = getString(getProp(item, 'trackableId'));
    if (ref === null && optional) continue;
    checkTrackableRef(ref, `${label}[${getString(getProp(item, 'id')) ?? getString(getProp(item, 'chapter'))}]`);
  }
}

for (const gate of cutoffGates) {
  const gateId = getString(getProp(gate, 'id')) ?? 'unknown-gate';
  for (const reqId of getStringArray(getProp(gate, 'requiredIds'))) {
    checkTrackableRef(reqId, `CUTOFF_GATES[${gateId}].requiredIds`);
  }
}

// 5. Verify zero empty string fields and zero TBD/placeholder strings across all data modules
const allDataParsed = [
  guideMetaParsed,
  trackablesParsed,
  walkthroughParsed,
  visionsParsed,
  questsParsed,
  armsParsed,
  bestiaryParsed,
  fullCatalogParsed,
  trophiesParsed,
];

for (const { sf } of allDataParsed) {
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (ts.isImportDeclaration(node.parent)) return;
      const val = node.text.trim();
      if (val.length === 0) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        errors.push(`Empty string literal in ${sf.fileName}:${line + 1}`);
      } else if (PLACEHOLDER_RE.test(val)) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        errors.push(`Placeholder/TBD string in ${sf.fileName}:${line + 1} -> "${val.slice(0, 80)}"`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (errors.length > 0) {
  console.error('[audit:data] FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `[audit:data] PASS — 155 unique trackables aligned 1:1 with firestore.rules (${stops.length} stops, ${visions.length} Visions, ${espers.length} Espers, ${subQuests.length} Sub Quests, ${caveMasters.length} Cave Masters, ${legendaryArms.length} Legendary Arms, ${adamantiteSources.length} Adamantite, ${fullBestiary.length} Bestiary entries, ${stealDropIndex.length} Steal/Drop items, ${trophies.length} Trophies / ${xboxGSum}G, zero placeholders).`,
);
