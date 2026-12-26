import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = process.cwd();
const expectedLocales = ['tr', 'en', 'de', 'fr', 'es', 'it', 'nl', 'sv', 'nb', 'da', 'ja', 'ko', 'pt'];
let errors = 0;

function fail(msg) {
  console.error(`[ERROR] ${msg}`);
  errors++;
}

function loadLocaleObject(localeCode) {
  const filePath = path.join(root, 'src', 'i18n', 'locales', `${localeCode}.ts`);
  if (!fs.existsSync(filePath)) {
    fail(`Missing locale file: ${filePath}`);
    return null;
  }
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function('exports', 'module', 'require', transpiled);
  fn(mod.exports, mod, () => ({}));
  const dict = mod.exports[localeCode];
  if (!dict || typeof dict !== 'object') {
    fail(`Locale ${localeCode}.ts does not export '${localeCode}' object`);
    return null;
  }
  return dict;
}

function extractPlaceholders(str) {
  return [...new Set([...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]))].sort();
}

// 1. Validate all 13 locales
const dicts = {};
for (const code of expectedLocales) {
  const obj = loadLocaleObject(code);
  if (obj) dicts[code] = obj;
}

const base = dicts.tr;
const baseKeys = base ? Object.keys(base).sort() : [];
if (baseKeys.length === 0) {
  fail('Turkish base locale (tr.ts) has 0 keys.');
}

for (const code of expectedLocales) {
  const dict = dicts[code];
  if (!dict) continue;
  const keys = Object.keys(dict).sort();
  const missing = baseKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !baseKeys.includes(k));
  if (missing.length > 0) fail(`${code}.ts missing keys: ${missing.join(', ')}`);
  if (extra.length > 0) fail(`${code}.ts has extra keys: ${extra.join(', ')}`);

  for (const key of keys) {
    const val = dict[key];
    if (typeof val !== 'string' || val.trim().length === 0) {
      fail(`${code}.ts key '${key}' is empty or not a string`);
      continue;
    }
    if (base && base[key]) {
      const basePh = extractPlaceholders(base[key]).join(',');
      const locPh = extractPlaceholders(val).join(',');
      if (basePh !== locPh) {
        fail(`${code}.ts key '${key}' placeholder mismatch: expected {${basePh}}, got {${locPh}}`);
      }
    }
    if (/tier[\s+\-_]*1/i.test(val)) {
      fail(`${code}.ts key '${key}' contains forbidden Tier 1 wording: "${val}"`);
    }
  }
}

// 2. Script sanity checks (Japanese, Korean, non-Turkish untranslated sentences)
if (dicts.ja && !/[\u3040-\u30ff\u4e00-\u9faf]/.test(dicts.ja.analyze_look_title)) {
  fail('ja.ts analyze_look_title does not contain Japanese characters.');
}
if (dicts.ko && !/[\uac00-\ud7af]/.test(dicts.ko.analyze_look_title)) {
  fail('ko.ts analyze_look_title does not contain Korean Hangul characters.');
}
for (const code of expectedLocales.filter((c) => c !== 'tr')) {
  if (!dicts[code]) continue;
  const turkishMarkers = ['Beğendiğin görünümü', 'Makyaj Çantam', 'Henüz kayıt yok'];
  for (const marker of turkishMarkers) {
    const allText = Object.values(dicts[code]).join('\n');
    if (allText.includes(marker)) {
      fail(`${code}.ts still contains untranslated Turkish text: "${marker}"`);
    }
  }
}

// 3. Scan src/ and App.tsx for forbidden "Tier 1" wording and raw Alert.alert
function walk(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) results.push(full);
  }
  return results;
}

const sourceFiles = [...walk(path.join(root, 'src')), path.join(root, 'App.tsx')];
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8');
  if (/tier[\s+\-_]*1/i.test(text)) {
    fail(`Forbidden "Tier 1" wording found in ${path.relative(root, file)}`);
  }
  if (/Alert\.alert\s*\(/.test(text)) {
    fail(`Raw Alert.alert found in ${path.relative(root, file)} — use ConfirmSheetModal instead`);
  }
}

// 4. Verify app.json
const appJsonPath = path.join(root, 'app.json');
if (!fs.existsSync(appJsonPath)) {
  fail('Missing app.json in root');
} else {
  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  const expo = appJson?.expo ?? {};
  if (expo.owner !== 'gizemm04') {
    fail(`app.json expo.owner must be 'gizemm04', got '${expo.owner}'`);
  }
  if (expo.extra?.eas?.projectId !== '28b4bf17-1d50-40c1-8eb0-aad265fae2fb') {
    fail(`app.json expo.extra.eas.projectId mismatch: got '${expo.extra?.eas?.projectId}'`);
  }
  if (expo.android?.package !== 'com.rouge.app') {
    fail(`app.json expo.android.package must be 'com.rouge.app', got '${expo.android?.package}'`);
  }
  const pickerPlugin = (expo.plugins ?? []).find(
    (p) => Array.isArray(p) && p[0] === 'expo-image-picker'
  );
  if (!pickerPlugin || pickerPlugin[1]?.microphonePermission !== false) {
    fail("app.json expo-image-picker plugin must explicitly set microphonePermission: false");
  }
  if (!expo.ios?.privacyManifests?.NSPrivacyAccessedAPITypes?.length) {
    fail('app.json expo.ios.privacyManifests.NSPrivacyAccessedAPITypes is missing');
  }
}

// 5. Verify eas.json in root alongside package.json, all profiles buildType: "apk", no unused react-native-svg
const easJsonPath = path.join(root, 'eas.json');
const pkgJsonPath = path.join(root, 'package.json');
if (!fs.existsSync(pkgJsonPath)) {
  fail('Missing package.json in root');
} else {
  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  if (pkgJson.dependencies?.['react-native-svg'] || pkgJson.devDependencies?.['react-native-svg']) {
    fail('package.json still lists unused react-native-svg dependency');
  }
}
if (!fs.existsSync(easJsonPath)) {
  fail('Missing eas.json in root alongside package.json');
} else {
  const easJson = JSON.parse(fs.readFileSync(easJsonPath, 'utf8'));
  const profiles = Object.keys(easJson?.build ?? {});
  if (profiles.length === 0) {
    fail('eas.json has no build profiles');
  }
  for (const prof of ['development', 'preview', 'production']) {
    if (!profiles.includes(prof)) {
      fail(`eas.json missing required profile '${prof}'`);
    }
  }
  for (const prof of profiles) {
    const bt = easJson.build[prof]?.android?.buildType;
    if (bt !== 'apk') {
      fail(`eas.json build.${prof}.android.buildType must be 'apk', got '${bt}'`);
    }
  }
  if (easJson.build?.production?.cache) {
    fail('eas.json build.production should not contain legacy cache settings');
  }
}

// 5b. Verify CNG hygiene (.gitignore & no leftover ios/ or Podfile.lock)
const gitignorePath = path.join(root, '.gitignore');
if (!fs.existsSync(gitignorePath)) {
  fail('Missing .gitignore');
} else {
  const gi = fs.readFileSync(gitignorePath, 'utf8');
  for (const entry of ['ios/', 'android/', 'Podfile.lock']) {
    if (!gi.includes(entry)) fail(`.gitignore must include '${entry}'`);
  }
}
if (fs.existsSync(path.join(root, 'ios'))) fail('Leftover ios/ directory exists in project root');
if (fs.existsSync(path.join(root, 'Podfile.lock'))) fail('Leftover Podfile.lock exists in project root');

// 6. Verify PLAN.md exists and is non-empty
const planPath = path.join(root, 'PLAN.md');
if (!fs.existsSync(planPath) || fs.readFileSync(planPath, 'utf8').trim().length < 200) {
  fail('PLAN.md missing or unexpectedly short');
}

// 7. Unit checks for bagMatcher & base64 decoder
function loadTsModule(relPath) {
  const filePath = path.join(root, relPath);
  const src = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  const mockRequire = (id) => {
    if (id === 'expo-image-manipulator') return { manipulateAsync: async () => ({}), SaveFormat: { JPEG: 'jpeg' } };
    if (id === 'jpeg-js') return { decode: () => ({ width: 1, height: 1, data: new Uint8Array(4) }) };
    if (id === './colorAnalysis') return loadTsModule('src/utils/colorAnalysis.ts');
    return {};
  };
  new Function('exports', 'module', 'require', transpiled)(mod.exports, mod, mockRequire);
  return mod.exports;
}

const colorMod = loadTsModule('src/utils/colorAnalysis.ts');
const bagMod = loadTsModule('src/utils/bagMatcher.ts');

const decodedB64 = colorMod.base64ToUint8Array('SGVsbG8=');
const asAscii = String.fromCharCode(...decodedB64);
if (asAscii !== 'Hello') {
  fail(`base64ToUint8Array failed: expected 'Hello', got '${asAscii}'`);
}

const parsedBag = bagMod.parseCommaSeparatedProducts(
  'Maybelline Fit Me 110, şeftali allık, kahverengi maskara, Şeftali Allık'
);
if (parsedBag.length !== 3) {
  fail(`parseCommaSeparatedProducts deduplication failed: expected 3, got ${parsedBag.length}`);
} else {
  if (parsedBag[0].category !== 'base') fail(`Expected base category, got ${parsedBag[0].category}`);
  if (parsedBag[1].category !== 'blush') fail(`Expected blush category, got ${parsedBag[1].category}`);
  if (parsedBag[2].category !== 'eye_liner_mascara') {
    fail(`Expected eye_liner_mascara category, got ${parsedBag[2].category}`);
  }
}

const edgeCases = [
  ['Gucci Blush', 'blush'],
  ['Bobbi Brown Lip Gloss', 'lip'],
  ['MAC Eyeshadow', 'eyeshadow'],
  ['Safari Bronzer', 'highlighter_bronzer'],
  ["L'Oréal Paris Telescopic Mascara — Carbon Black", 'eye_liner_mascara'],
  ['Clinique Almost Lipstick — Black Honey', 'lip'],
  ['Rare Beauty Soft Pinch Liquid Blush — Hope', 'blush'],
];
for (const [label, expectedCat] of edgeCases) {
  const got = bagMod.inferCategoryFromName(label).category;
  if (got !== expectedCat) {
    fail(`inferCategoryFromName('${label}') expected '${expectedCat}', got '${got}'`);
  }
}

const sampleLook = colorMod.buildSampleLookAnalysis();
const matchedBlush = bagMod.matchLookStepWithBag(
  sampleLook.steps.find((s) => s.category === 'blush'),
  parsedBag
);
if (!matchedBlush) {
  fail('matchLookStepWithBag failed to match blush step with peach blush in bag.');
}

const farMatch = bagMod.matchLookStepWithBag(
  { id: 'far-lip', category: 'lip', finish: 'glossy', colorHex: '#F5D0C5', shadeKey: 'shade_lip_honey_nude', tipKey: 'tip_lip_gloss' },
  [{ id: 'dark-lip', name: 'Deep Navy Lip', category: 'lip', finish: 'matte', colorHex: '#102030', createdAt: new Date().toISOString() }]
);
if (farMatch !== null) {
  fail(`matchLookStepWithBag must return null for distant colors, got ${farMatch.name}`);
}

// 7b. Verify product alternatives cover every shade_* key in tr.ts with 2 complete brand/product/shade entries
const altMod = loadTsModule('src/data/productAlternatives.ts');
const shadeKeys = baseKeys.filter((k) => k.startsWith('shade_'));
for (const sk of shadeKeys) {
  const pair = altMod.PRODUCT_ALTERNATIVES?.[sk];
  if (!Array.isArray(pair) || pair.length < 2) {
    fail(`PRODUCT_ALTERNATIVES missing 2 alternatives for '${sk}'`);
    continue;
  }
  for (const item of pair) {
    if (!item?.brand?.trim() || !item?.productName?.trim() || !item?.shade?.trim()) {
      fail(`PRODUCT_ALTERNATIVES['${sk}'] has incomplete entry: ${JSON.stringify(item)}`);
    }
  }
}
if (dicts.tr?.look_alternatives_heading !== 'Benzer etki için alternatifler') {
  fail(`tr.ts look_alternatives_heading mismatch: got '${dicts.tr?.look_alternatives_heading}'`);
}
if (
  dicts.tr?.brand_disclaimer !==
  'Önerilen ürünler bilgilendirme amaçlıdır; adı geçen markalarla resmi bir iş birliğimiz bulunmamaktadır.'
) {
  fail(`tr.ts brand_disclaimer mismatch: got '${dicts.tr?.brand_disclaimer}'`);
}
if (dicts.tr?.saved_filter_palettes !== 'Renk Paletim') {
  fail(`tr.ts saved_filter_palettes must be 'Renk Paletim', got '${dicts.tr?.saved_filter_palettes}'`);
}
if (dicts.tr?.undertone_result_title !== 'Renk Paletim') {
  fail(`tr.ts undertone_result_title must be 'Renk Paletim', got '${dicts.tr?.undertone_result_title}'`);
}
if (dicts.en?.undertone_result_title !== 'My Color Palette') {
  fail(`en.ts undertone_result_title must be 'My Color Palette', got '${dicts.en?.undertone_result_title}'`);
}
if (!dicts.tr?.palette_contour || !dicts.en?.palette_contour) {
  fail('Missing palette_contour translation in tr.ts or en.ts');
}
if (!dicts.tr?.bag_gallery_btn || !dicts.en?.bag_gallery_btn) {
  fail('Missing bag_gallery_btn translation in tr.ts or en.ts');
}
for (const [loc, re] of [
  ['tr', /imza\s+palet/i],
  ['en', /signature\s+palette/i],
]) {
  const joined = Object.values(dicts[loc] ?? {}).join('\n');
  if (re.test(joined)) {
    fail(`${loc}.ts still contains outdated palette label matching ${re}`);
  }
}

// 8. Assets exist
for (const asset of ['icon.png', 'adaptive-icon.png', 'splash-icon.png', 'favicon.png']) {
  const assetPath = path.join(root, 'assets', asset);
  if (!fs.existsSync(assetPath) || fs.statSync(assetPath).size < 100) {
    fail(`Missing or empty asset: assets/${asset}`);
  }
}

// 9. Verify default language is English ('en')
const i18nIndexPath = path.join(root, 'src', 'i18n', 'index.tsx');
const i18nIndexSrc = fs.readFileSync(i18nIndexPath, 'utf8');
if (!i18nIndexSrc.includes("useState<LanguageCode>('en')")) {
  fail("src/i18n/index.tsx must initialize default language with useState<LanguageCode>('en')");
}

if (errors > 0) {
  console.error(`\nFAILED with ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `\nPASS: ${expectedLocales.length} locales (${baseKeys.length} keys each), ${shadeKeys.length} shade alternatives (2 each), exact heading & disclaimer, zero Tier 1 wording, zero Alert.alert, app.json & eas.json & CNG hygiene verified, PLAN.md present, assets present, bag matcher & base64 unit tests passed!`
);
