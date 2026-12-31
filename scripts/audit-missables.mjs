import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const read = (relPath) => fs.readFileSync(path.resolve(ROOT, relPath), 'utf8');

const metaText = read('src/data/guideMeta.ts');
const wtText = read('src/data/walkthroughData.ts');
const armsText = read('src/data/armsGearData.ts');

const errors = [];

function parseSource(relPath) {
  const text = read(relPath);
  const kind = relPath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(relPath, text, ts.ScriptTarget.Latest, true, kind);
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

// 1. Verify all 6 CUTOFF_GATES point to valid WALKTHROUGH_STOPS
const metaSf = parseSource('src/data/guideMeta.ts');
const wtSf = parseSource('src/data/walkthroughData.ts');
const gates = getExportedArray(metaSf, 'CUTOFF_GATES');
const stops = getExportedArray(wtSf, 'WALKTHROUGH_STOPS');
const stopIds = new Set(stops.map((s) => getString(getProp(s, 'id'))).filter(Boolean));

if (gates.length !== 6) {
  errors.push(`CUTOFF_GATES: expected 6 gates, found ${gates.length}`);
}
for (const gate of gates) {
  const id = getString(getProp(gate, 'id')) ?? 'unknown-gate';
  const stopId = getString(getProp(gate, 'stopId'));
  if (!stopId || !stopIds.has(stopId)) {
    errors.push(`CUTOFF_GATES[${id}] references invalid stopId "${stopId}"`);
  }
}

// 2. Verify specific permanent missable, lock-in, Gil budget, and v1.0.2.0 invariants
const checks = [
  [
    'Ch. 1 Burning Grandshelt Castle 2 one-time chests documented (Antidote Herb ×4 & Flame Scroll I ×2)',
    metaText.includes('Antidote Herb ×4') &&
      metaText.includes('Flame Scroll I ×2') &&
      wtText.includes('Antidote Herb ×4') &&
      wtText.includes('Flame Scroll I ×2'),
  ],
  [
    'Ch. 3 Old Town, Olderion 3 permanent chests documented (Ether, Mist Hi-Potion, Lightning Scroll I ×3)',
    metaText.includes('Ether') &&
      metaText.includes('Mist Hi-Potion') &&
      metaText.includes('Lightning Scroll I ×3') &&
      wtText.includes('Mist Hi-Potion') &&
      wtText.includes('Lightning Scroll I ×3'),
  ],
  [
    'Ch. 5 Airship rotating shop warning & 99,000 Gil budget verified',
    metaText.includes('99,000 Gil') &&
      wtText.includes('99,000 Gil') &&
      armsText.includes('99,000 Gil'),
  ],
  [
    'Ch. 6 Airship rotating shop warning & 318,000 Gil budget verified',
    metaText.includes('318,000 Gil') &&
      wtText.includes('318,000 Gil') &&
      armsText.includes('318,000 Gil'),
  ],
  [
    'Ch. 7 Airship rotating shop warning & 420,000 Gil budget verified',
    metaText.includes('420,000 Gil') &&
      wtText.includes('420,000 Gil') &&
      armsText.includes('420,000 Gil'),
  ],
  [
    'Ch. 4 unwarned Zoldaad Castle lock-in warning verified',
    /Unwarned Lock-In/i.test(wtText) && wtText.includes('Zoldaad Castle'),
  ],
  [
    'Ch. 5 unwarned Tower of Mysidia lock-in warning verified',
    metaText.includes('Tower of Mysidia') &&
      wtText.includes('Tower of Mysidia') &&
      wtText.includes('Tellus'),
  ],
  [
    'Update v1.0.2.0 Colosseum compensation note (shining spot at reception desk) verified',
    metaText.includes('v1.0.2.0') &&
      metaText.includes('Colosseum') &&
      metaText.includes('shining spot') &&
      metaText.includes('3D Resonance Movie'),
  ],
];

for (const [label, ok] of checks) {
  if (!ok) errors.push(`Missing invariant: ${label}`);
}

// 3. Verify zero spoiler leaks inside safe aliases or unredacted copy across all data modules
const SPOILER_TOKEN_RE = /\[\[SPOILER:([^|\]]+)\|([^\]]+)\]\]/g;
const INTERNAL_KEY_PROPS = new Set([
  'id',
  'stopId',
  'trackableId',
  'substoryTrackableId',
  'relatedTrackableIds',
  'cutoffChecklistIds',
  'requiredIds',
]);

const SPOILER_SECRETS = [
  'Crystal Tower',
  'Chaotic Darkness',
  'The Keen of Fury',
  'Ultima Weapon',
  'Sephiroth',
  'Archwitch Fina',
  'Dark Fina',
  'Shinryu',
  'Omega',
  'Bahamut',
  'Jake',
  'Sakura',
  'Raegen',
  'Sol',
];

function collectTsxFiles(relDir) {
  const absDir = path.resolve(ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const childRel = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(childRel));
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      results.push(childRel);
    }
  }
  return results;
}

const dataFiles = [
  'src/data/guideMeta.ts',
  'src/data/trackables.ts',
  'src/data/walkthroughData.ts',
  'src/data/visionsPartyData.ts',
  'src/data/questsWorldData.ts',
  'src/data/armsGearData.ts',
  'src/data/bestiaryFarmingData.ts',
  'src/data/trophiesPlatformsData.ts',
  ...collectTsxFiles('src/components'),
];

function isInternalIdValue(node) {
  let curr = node.parent;
  while (curr) {
    if (ts.isPropertyAssignment(curr)) {
      const propName = ts.isIdentifier(curr.name)
        ? curr.name.text
        : ts.isStringLiteral(curr.name)
          ? curr.name.text
          : '';
      if (INTERNAL_KEY_PROPS.has(propName)) return true;
    }
    if (ts.isImportDeclaration(curr)) return true;
    curr = curr.parent;
  }
  return false;
}

for (const file of dataFiles) {
  const sf = parseSource(file);
  const visit = (node) => {
    if (
      (ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isJsxText(node)) &&
      !isInternalIdValue(node)
    ) {
      const raw = node.text;
      const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));

      // Check every token's safe alias does not leak its own secret or any secret
      SPOILER_TOKEN_RE.lastIndex = 0;
      let match = SPOILER_TOKEN_RE.exec(raw);
      while (match !== null) {
        const alias = match[1].trim();
        const secret = match[2].trim();
        if (!alias || !secret) {
          errors.push(`Malformed spoiler token in ${file}:${line + 1}`);
        } else if (alias.toLowerCase().includes(secret.toLowerCase())) {
          errors.push(`Spoiler alias leaks secret in ${file}:${line + 1} -> "${alias}"`);
        }
        match = SPOILER_TOKEN_RE.exec(raw);
      }

      // Check redacted text contains zero unredacted spoiler secrets
      const redacted = raw.replace(SPOILER_TOKEN_RE, '$1');
      for (const secret of SPOILER_SECRETS) {
        const re = new RegExp(`\\b${secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(redacted)) {
          errors.push(
            `Unredacted spoiler "${secret}" leaked in ${file}:${line + 1} -> "${redacted.slice(0, 90)}"`,
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (errors.length > 0) {
  console.error('[audit:missables] FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `[audit:missables] PASS — All ${gates.length} cutoff gates, Ch. 1/3 chests, Ch. 5–7 Airship budgets (99k/318k/420k), Ch. 4/5 lock-ins, v1.0.2.0 Colosseum fix, and zero spoiler leaks verified.`,
);
