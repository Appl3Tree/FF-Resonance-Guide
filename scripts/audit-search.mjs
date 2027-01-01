import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const read = (relPath) => fs.readFileSync(path.resolve(ROOT, relPath), 'utf8');

const SPOILER_TOKEN_RE = /\[\[SPOILER:([^|\]]+)\|([^\]]+)\]\]/g;
const formatSpoiler = (text, spoilerSafe) =>
  text.replace(SPOILER_TOKEN_RE, (_m, alias, secret) =>
    spoilerSafe ? alias.trim() : secret.trim(),
  );

const dataFiles = [
  'src/data/walkthroughData.ts',
  'src/data/visionsPartyData.ts',
  'src/data/questsWorldData.ts',
  'src/data/armsGearData.ts',
  'src/data/bestiaryFarmingData.ts',
  'src/data/fullBestiaryCatalog.ts',
  'src/data/trophiesPlatformsData.ts',
];

const INTERNAL_KEY_PROPS = new Set([
  'id',
  'enemyId',
  'stopId',
  'trackableId',
  'substoryTrackableId',
  'relatedTrackableIds',
  'cutoffChecklistIds',
  'requiredIds',
]);

function extractVisibleStrings(relPath) {
  const sf = ts.createSourceFile(relPath, read(relPath), ts.ScriptTarget.Latest, true);
  const strings = [];
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      let skip = false;
      let curr = node.parent;
      while (curr) {
        if (ts.isImportDeclaration(curr)) {
          skip = true;
          break;
        }
        if (ts.isPropertyAssignment(curr)) {
          const propName = ts.isIdentifier(curr.name)
            ? curr.name.text
            : ts.isStringLiteral(curr.name)
              ? curr.name.text
              : '';
          if (INTERNAL_KEY_PROPS.has(propName)) {
            skip = true;
            break;
          }
        }
        curr = curr.parent;
      }
      if (!skip) strings.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return strings;
}

const errors = [];
const allStrings = dataFiles.flatMap((file) => extractVisibleStrings(file));
const safeCorpus = allStrings.map((s) => formatSpoiler(s, true)).join('\n').toLowerCase();
const revealedCorpus = allStrings.map((s) => formatSpoiler(s, false)).join('\n').toLowerCase();

// 1. Verify key search probes across walkthrough + all 5 encyclopedias (safe mode)
const safeProbes = [
  'burning grandshelt',
  'old town',
  '99,000 gil',
  '318,000 gil',
  '420,000 gil',
  'aileen',
  'adamantite',
  'chamber of arms',
  'cactuar island',
  'metal gigantuar',
  'king gil snapper',
  'mysidia radar',
  'magic pot',
  'jump rope',
  'mog tag',
  'oblivion palace',
  'bladeblitz',
  'first strike',
  'mastery pendant',
  'carbuncle',
  'mechabo',
  'final dungeon',
  'crater superboss',
  'whirlpool boss',
  '8th hero',
  'vita cloak',
  'master tonberry',
  'chef’s knife',
  'iron sandals',
  'a-type magitek armor+',
  'carmine armor',
  'guardbreaker',
];

const missingSafe = safeProbes.filter((probe) => !safeCorpus.includes(probe));
if (missingSafe.length > 0) {
  errors.push(`Missing search probes in spoiler-safe corpus: ${missingSafe.join(', ')}`);
}

// 2. Verify spoiler-safe non-leak & revealed discoverability invariants
const spoilerSecrets = [
  'crystal tower',
  'chaotic darkness',
  'the keen of fury',
  'ultima weapon',
  'sephiroth',
  'archwitch fina',
  'dark fina',
  'shinryu',
  'omega',
  'bahamut',
  'jake',
  'sakura',
  'raegen',
  'sol',
];

for (const secret of spoilerSecrets) {
  const re = new RegExp(`\\b${secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  if (re.test(safeCorpus)) {
    errors.push(`Spoiler-safe search leak: "${secret}" matched while spoilerSafe=true`);
  }
  if (!re.test(revealedCorpus)) {
    errors.push(`Revealed search miss: "${secret}" did not match while spoilerSafe=false`);
  }
}

// 3. Verify lazy data chunks and firebase are not eagerly imported in trackables.ts or App.tsx
const forbiddenModules = [
  'visionsPartyData',
  'questsWorldData',
  'armsGearData',
  'bestiaryFarmingData',
  'fullBestiaryCatalog',
  'trophiesPlatformsData',
];

const checkEagerImports = (relPath) => {
  const abs = path.resolve(ROOT, relPath);
  if (!fs.existsSync(abs)) return;
  const sf = ts.createSourceFile(relPath, fs.readFileSync(abs, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt)) continue;
    if (stmt.importClause?.isTypeOnly) continue;
    const spec = ts.isStringLiteral(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : '';
    for (const mod of forbiddenModules) {
      if (spec.includes(mod)) {
        errors.push(`Eager static import of lazy data module "${mod}" in ${relPath}`);
      }
    }
    if (/^firebase\//.test(spec)) {
      errors.push(`Eager static import of Firebase SDK "${spec}" in ${relPath}`);
    }
  }
};

// Targeted Ch. 6/7 boss spoiler non-leak check inside fullBestiaryCatalog.ts
const catalogSafeStrings = extractVisibleStrings('src/data/fullBestiaryCatalog.ts')
  .map((s) => formatSpoiler(s, true))
  .join('\n')
  .toLowerCase();
if (/\blasswell\b/i.test(catalogSafeStrings)) {
  errors.push('Spoiler-safe catalog leak: "lasswell" appeared unredacted in fullBestiaryCatalog.ts');
}
if (/\bumbra\b/i.test(catalogSafeStrings)) {
  errors.push('Spoiler-safe catalog leak: "umbra" appeared unredacted in fullBestiaryCatalog.ts');
}

checkEagerImports('src/data/trackables.ts');
checkEagerImports('src/App.tsx');
checkEagerImports('src/components/views/WalkthroughView.tsx');

// 4. Verify dist/index.html (if built) does not preload firebase or any lazy data chunk
const distIndexPath = path.resolve(ROOT, 'dist/index.html');
const lazyChunkPattern =
  /(?:firebase|visions-party-data|quests-world-data|arms-gear-data|bestiary-farming-data|full-bestiary-catalog|trophies-platforms-data)/i;

if (fs.existsSync(distIndexPath)) {
  const html = fs.readFileSync(distIndexPath, 'utf8');
  const preloadTags = [...html.matchAll(/<(?:link|script)\b[^>]*>/gi)].map((m) => m[0]);
  for (const tag of preloadTags) {
    if (lazyChunkPattern.test(tag)) {
      errors.push(`dist/index.html preloads lazy chunk or firebase: ${tag}`);
    }
  }

  const distAssetsDir = path.resolve(ROOT, 'dist/assets');
  if (fs.existsSync(distAssetsDir)) {
    const entryJs = fs
      .readdirSync(distAssetsDir)
      .find((file) => file.startsWith('index-') && file.endsWith('.js'));
    if (entryJs) {
      const bundle = fs.readFileSync(path.join(distAssetsDir, entryJs), 'utf8');
      const staticImports = [...bundle.matchAll(/import\s*[^;]*from\s*["']\.\/([^"']+)["']/g)].map(
        (m) => m[1],
      );
      for (const imp of staticImports) {
        if (lazyChunkPattern.test(imp)) {
          errors.push(`dist/assets/${entryJs} statically imports lazy chunk or firebase: ${imp}`);
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error('[audit:search] FAILED:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `[audit:search] PASS — All ${safeProbes.length} search probes & ${spoilerSecrets.length} spoiler-safe non-leak invariants passed, and lazy chunks + firebase remain isolated.`,
);
