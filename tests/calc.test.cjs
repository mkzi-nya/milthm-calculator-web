#!/usr/bin/env node
/**
 * Zero-dependency test suite for MilthmCalc modules, parsers, renderers,
 * i18n catalogs, and localized documentation.
 *
 * Run: node tests/calc.test.cjs
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const reality = require('../js/calc/reality.js');
const assets = require('../js/calc/assets.js');
const parsers = require('../js/calc/parsers.js');
const milaerno = require('../js/calc/render-milaerno.js');

const EXPECTED_LANGS = ['zh', 'zh-tw', 'en', 'ja', 'ko', 'ru', 'es', 'it', 'vi'];

function loadConstantsMap() {
  const src = fs.readFileSync(path.join(ROOT, 'js/constant.js'), 'utf8');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${src}; globalThis.__constants = constants;`, ctx);
  return ctx.__constants;
}

function slugifyHeading(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}

function testRealityFormulas() {
  // Boundary & piecewise checks
  assert.equal(reality.calculateReality(1000000, 0), 0);
  assert.equal(reality.calculateReality(599999, 12.0), 0);
  assert.equal(reality.calculateReality(600000, 12.0), 0);
  assert.equal(reality.calculateReality(1000000, 12.0), 13.5);
  assert.equal(reality.calculateReality(1010000, 12.0), 13.5);
  assert.equal(reality.calculateReality(850000, 10.0), 10.0);
  assert.ok(Math.abs(reality.calculateReality(925000, 10.0) - 10.75) < 1e-9);
  assert.ok(Math.abs(reality.calculateReality(700000, 10.0) - 3.5) < 1e-9);
  assert.ok(Math.abs(reality.calculateReality(650000, 10.0) - 1.75) < 1e-9);
  assert.equal(reality.calculateReality(650000, 2.5), 0);

  // Inverse round-trip check across all branches
  for (const c of [1.0, 3.0, 6.5, 10.2, 12.5]) {
    for (let t = 0.05; t <= c + 1.5; t = Number((t + 0.25).toFixed(2))) {
      const score = reality.findTargetScore(c, t);
      assert.equal(typeof score, 'number', `Expected numeric score for c=${c}, t=${t}`);
      assert.ok(score >= 600000 && score <= 1000000, `Score out of bounds: ${score}`);
      const achieved = reality.calculateReality(score, c);
      assert.ok(
        achieved + 1e-6 >= t,
        `Inverse mismatch for c=${c}, target=${t}: score=${score} -> ${achieved}`
      );
    }
    assert.equal(reality.findTargetScore(c, c + 1.6), 'Unable to deduce points');
  }

  // B20 average
  const fakeItems = Array.from({ length: 25 }, (_, i) => ({ singleRealityRaw: i + 1 }));
  // Top 20 are 6..25 -> sum = 310 -> /20 = 15.5
  assert.equal(reality.calculateBest20Average(fakeItems), 15.5);
  assert.equal(reality.truncateDecimal(12.34569, 4), 12.3456);

  // Goal score: raising B20 from 12.000 to >= 12.005 needs +0.10 single reality
  const goal = reality.computeGoalScore(
    { constantv3: 11.5, singleRealityRaw: 12.0 },
    12.0,
    12.0,
    'No remaining'
  );
  assert.equal(typeof goal, 'number');
  assert.ok(reality.calculateReality(goal, 11.5) >= 12.1 - 1e-6);
}

function testJsonExtractionAndParsing(constantsMap) {
  // Quoted braces inside JSON strings must not confuse extractor
  const tricky =
    'junk prefix {"Username":"User {with} braces } inside","SongRecordsV3":[]} trailing garbage';
  const extracted = reality.extractJsonObject(tricky);
  assert.ok(extracted);
  assert.equal(JSON.parse(extracted).Username, 'User {with} braces } inside');

  // Parse real constant IDs
  const sampleIds = Object.keys(constantsMap).slice(0, 5);
  const inputJson = JSON.stringify({
    Username: 'TestPlayer',
    Nickname: '测试玩家',
    UserID: '42',
    SongRecordsV3: sampleIds.map((id, idx) => ({
      BeatmapID: id,
      BestScore: 950000 + idx * 10000,
      BestAccuracy: 0.9912,
      BestLevel: idx === 4 ? 0 : 1,
      AchievedStatus: idx === 4 ? [0, 2, 3, 4, 5] : [0, 3, 4, 5]
    }))
  });

  const parsed = reality.parseCalculatorData(inputJson, constantsMap);
  assert.equal(parsed.username, 'TestPlayer');
  assert.equal(parsed.nickname, '测试玩家');
  assert.equal(parsed.items.length, 5);
  // Sorted descending by singleRealityRaw
  for (let i = 1; i < parsed.items.length; i += 1) {
    assert.ok(parsed.items[i - 1].singleRealityRaw >= parsed.items[i].singleRealityRaw);
  }

  // Progress & icon mapping
  const progress = reality.calculateChartProgress(parsed.items, constantsMap);
  assert.ok(progress.CB.all > 0 && progress.DZ.all > 0);
  assert.deepEqual(reality.getLevelIconInfo({ bestLevel: 0, achievedStatus: [0, 2, 3, 4, 5] }), {
    iconName: '0',
    iconFile: '0.png',
    iconCssClass: 'icon-0',
    gradeClass: 'R'
  });
  assert.deepEqual(reality.getLevelIconInfo({ bestLevel: 1, achievedStatus: [0, 3, 4, 5] }), {
    iconName: '10',
    iconFile: '10.png',
    iconCssClass: 'icon-10',
    gradeClass: 'AP'
  });
  assert.deepEqual(reality.getLevelIconInfo({ bestLevel: 2, achievedStatus: [0, 3, 4] }), {
    iconName: '21',
    iconFile: '21.png',
    iconCssClass: 'icon-21',
    gradeClass: 'FC'
  });
}

function testAssetsUtilities(constantsMap) {
  assert.equal(assets.songNameToCssClass('Fly To Meteor (Milthm Edit)'), 'fly_to_meteor_feat兔柒_milthm_edit');
  assert.equal(assets.songNameToCssClass('LiFE Garden'), 'life_garden_extended_mix');
  assert.equal(assets.songNameToCssClass('Dum! Dum!! Dum!!!'), 'dum_dum_dum');
  assert.equal(assets.escapeHtml('<script>"\'&'), '&lt;script&gt;&quot;&#39;&amp;');

  // Verify every song in js/constant.js resolves to an actual file in ./jpgs/
  const songNames = [...new Set(Object.values(constantsMap).map(v => v.name))];
  for (const name of songNames) {
    const urls = assets.songNameToCoverUrls(name).filter(u => !u.endsWith('img-error.webp'));
    const exists = urls.some(u => {
      const rel = decodeURIComponent(u.replace(/^\.\//, ''));
      return fs.existsSync(path.join(ROOT, rel));
    });
    assert.ok(exists, `No direct cover file found for song "${name}" (tried: ${urls.join(', ')})`);
  }

  // Verify subsetted WOFF2 fonts and optimized WebP icons exist
  assert.ok(fs.existsSync(path.join(ROOT, 'fonts/dist/reality-digits.woff2')));
  assert.ok(fs.existsSync(path.join(ROOT, 'fonts/dist/chill-round-subset.woff2')));
  for (const icon of ['0', '1', '10', '11', '20', '21', '6', '1-star', '3-star', '114514-star']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'jpgs/icons-opt', `${icon}.webp`)), `Missing opt icon ${icon}.webp`);
  }
}

async function testParsers(constantsMap) {
  // 1. PNG embedded userdata with UTF-8 characters
  const samplePayload = JSON.stringify({ Username: '雨露プレイヤー', SongRecordsV3: [] });
  const fakePng = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff]),
    Buffer.from(`userdata:${samplePayload}`, 'utf8')
  ]);
  assert.equal(parsers.parsePngUserData(fakePng), samplePayload);

  // 2. Windows .reg UTF-8 hex with line breaks
  const hexBytes = Array.from(Buffer.from(samplePayload, 'utf8'))
    .map(b => b.toString(16).padStart(2, '0'))
    .join(',');
  const regText = `Windows Registry Editor Version 5.00\n\n[HKEY_CURRENT_USER\\Software\\Morizero\\Milthm]\n"PlayerFile_h12345"=hex:${hexBytes},00\n`;
  assert.equal(parsers.parseRegSave(regText), samplePayload);

  // 3. Android XML shared_prefs
  const xmlText = `<?xml version="1.0"?><map><string name="PlayerFile">${encodeURIComponent(samplePayload)}</string></map>`;
  assert.equal(parsers.parseXmlSave(xmlText), samplePayload);

  // 4. Linux prefs Base64
  const prefsText = `<unity_prefs><pref name="PlayerFile" type="string">${Buffer.from(samplePayload, 'utf8').toString('base64')}</pref></unity_prefs>`;
  assert.equal(parsers.parsePrefsSave(prefsText), samplePayload);

  // 5. Real SQLite saves.db & data.db round-trip via local sql-wasm.js
  const initSqlJs = require('../js/sql-wasm.js');
  const wasmBinary = fs.readFileSync(path.join(ROOT, 'js/sql-wasm.wasm'));
  const SQL = await initSqlJs({ wasmBinary });

  const sampleChartId = Object.keys(constantsMap)[0];
  const savePayload = JSON.stringify({
    Username: 'SqlPlayer',
    SongRecordsV3: [
      {
        BeatmapID: sampleChartId,
        BestScore: 1000000,
        BestAccuracy: 0.995,
        BestLevel: 1,
        AchievedStatus: [0, 3, 4, 5]
      }
    ]
  });

  // Test saves.db template round-trip (small + large 60KB multi-overflow-page payload)
  // verifying pure-JS sqlite-lite matches sql.js identically!
  const savesDbPath = path.join(ROOT, 'files/saves.db');
  const templateDb = new SQL.Database(fs.readFileSync(savesDbPath));
  templateDb.run("UPDATE kv SET value = ? WHERE key = 'PlayerFileV2'", [savePayload]);
  const exportedSaves = templateDb.export();
  templateDb.close();

  const savesResWasm = parsers.parseDatabaseBuffer(exportedSaves, SQL);
  const savesResLite = parsers.parseDatabaseBufferLite(exportedSaves);
  assert.deepEqual(savesResLite, savesResWasm);
  assert.equal(savesResLite.kind, 'saves');
  const parsedSave = reality.parseCalculatorData(savesResLite.jsonText, constantsMap);
  assert.equal(parsedSave.username, 'SqlPlayer');
  assert.equal(parsedSave.items.length, 1);

  // Large 60KB+ JSON payload spanning 15+ SQLite overflow pages
  const allChartIds = Object.keys(constantsMap);
  const bigSavePayload = JSON.stringify({
    Username: 'Overflow测试プレイヤー',
    SongRecordsV3: allChartIds.map((id, i) => ({
      BeatmapID: id,
      BestScore: 900000 + (i % 110000),
      BestAccuracy: 0.9876,
      BestLevel: 2,
      AchievedStatus: [0, 3, 4]
    }))
  });
  assert.ok(bigSavePayload.length > 40000, 'Expected large multi-overflow payload');
  const bigDb = new SQL.Database(fs.readFileSync(savesDbPath));
  bigDb.run("UPDATE kv SET value = ? WHERE key = 'PlayerFileV2'", [bigSavePayload]);
  const exportedBig = bigDb.export();
  bigDb.close();
  const bigLite = parsers.parseDatabaseBufferLite(exportedBig);
  assert.equal(bigLite.kind, 'saves');
  assert.equal(bigLite.jsonText, bigSavePayload);

  // Test saves_old.db in repo with sqlite-lite vs sql.js
  const oldDbPath = path.join(ROOT, 'files/saves_old.db');
  if (fs.existsSync(oldDbPath)) {
    const oldBuf = fs.readFileSync(oldDbPath);
    const sqliteLite = require('../js/calc/sqlite-lite.js');
    const liteDb = sqliteLite.openReadOnly(oldBuf);
    const wasmDb = new SQL.Database(oldBuf);
    const wasmTables = parsers.getAllTables(wasmDb);
    assert.deepEqual(liteDb.getTableNames().sort(), wasmTables.sort());
    wasmDb.close();
  }

  // Test multi-page data.db (interior + leaf B-tree pages, 300 rows, INTEGER PRIMARY KEY)
  const histDb = new SQL.Database();
  histDb.run(
    'CREATE TABLE scores (id INTEGER PRIMARY KEY, chart_id TEXT, username TEXT, score INTEGER, score_accuracy REAL, grade TEXT, score_exact_count INTEGER, score_perfect_count INTEGER, score_great_count INTEGER, score_good_count INTEGER, score_bad_count INTEGER, score_miss_count INTEGER, played_at TEXT)'
  );
  for (let i = 0; i < 300; i += 1) {
    const cid = allChartIds[i % allChartIds.length];
    histDb.run(
      'INSERT INTO scores (chart_id, username, score, score_accuracy, grade, score_exact_count, score_perfect_count, score_great_count, score_good_count, score_bad_count, score_miss_count, played_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [cid, 'HistPlayer', 950000 + i * 100, 0.99125, 'SS', 400 + i, 20, 1, 0, 0, 0, `2026-01-01T00:${String(i % 60).padStart(2, '0')}:00Z`]
    );
  }
  const exportedHist = histDb.export();
  histDb.close();

  const histResWasm = parsers.parseDatabaseBuffer(exportedHist, SQL);
  const histResLite = parsers.parseDatabaseBufferLite(exportedHist);
  assert.equal(histResLite.kind, 'history');
  assert.equal(histResLite.scores.length, 300);
  assert.deepEqual(histResLite.scores, histResWasm.scores);

  const convertedPlayerFile = reality.scoresToPlayerFile(histResLite.scores, 'HistPlayer', constantsMap);
  const mixed = reality.scoresToPlayerFile([
    {chart_id: allChartIds[0], modifiers: 'TouchMode', score: 970000},
    {chart_id: allChartIds[0], modifiers: 'KeyboardMode', score: 990000},
    {chart_id: allChartIds[1], modifiers: 'TouchMode', score: 950000}
  ], 'Player', constantsMap);
  assert.deepEqual(mixed.SongRecordsV3.map(r => r.BestScore), [990000, 950000]);
  assert.ok(convertedPlayerFile.SongRecordsV3.length > 0);
}

function testMilAernoGenerator(constantsMap) {
  const sampleId = Object.keys(constantsMap)[0];
  const adversarialUser = `Bad'</script><img src=x onerror=alert(1)>`;
  const rawJson = JSON.stringify({
    Username: adversarialUser,
    SongRecordsV3: [
      {
        BeatmapID: sampleId,
        BestScore: 1005000,
        BestAccuracy: 0.999,
        BestLevel: 1,
        AchievedStatus: [0, 3, 4, 5]
      }
    ]
  });

  const parsed = reality.parseCalculatorData(rawJson, constantsMap);
  const html = milaerno.buildMilAernoDocument({
    allItems: parsed.items,
    constantsMap,
    settings: { cardCount: 22, includeNonReality: false, aprilFools: false, apOnly: false, customBgFile: null },
    userInfo: {
      username: parsed.username,
      nickname: parsed.username,
      userID: '1',
      average: parsed.average,
      averageTruncated: parsed.averageTruncated
    },
    rawUserData: rawJson,
    tipHtml: 'Tip: safe',
    pageUrl: 'https://example.test/',
    userAgent: 'NodeTest',
    updatedText: 'Updated test',
    lang: 'en',
    assets: {
      bgDataUrl: 'data:image/png;base64,AA==',
      v3BgDataUrl: 'data:image/png;base64,AA==',
      mainBtnBgDataUrl: 'data:image/png;base64,AA==',
      v50BgDataUrl: 'data:image/png;base64,AA==',
      errorImgDataUrl: 'data:image/png;base64,AA==',
      backgrounds: ['./jpgs/background/1.avif'],
      initialBgIndex: 0,
      resolveCoverDataUrl: () => 'data:image/png;base64,AA=='
    }
  });

  // Ensure adversarial username was escaped in HTML body
  assert.ok(!html.includes('<img src=x onerror=alert(1)>'), 'Raw XSS tag leaked into HTML');

  // Ensure embedded JSON script tag decodes back to exact original string
  const jsonTagMatch = html.match(/<script type="application\/json" id="milthm-userdata">([\s\S]*?)<\/script>/);
  assert.ok(jsonTagMatch, 'Missing milthm-userdata script tag');
  assert.equal(JSON.parse(jsonTagMatch[1]), rawJson);

  // Ensure no slow external html-to-image CDN or laggy backdrop-filter on cards
  assert.ok(!html.includes('html-to-image'), 'MilAerno should use fast native Canvas export, not html-to-image CDN');
  assert.ok(!html.includes('backdrop-filter'), 'MilAerno cards should not use laggy backdrop-filter');

  // Ensure inline controller script compiles cleanly as valid JS
  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scriptMatches.length >= 1, 'Missing inline controller script');
  const controllerCode = scriptMatches[scriptMatches.length - 1][1];
  assert.doesNotThrow(() => new Function(controllerCode), 'Generated controller JS has a syntax error');

  // Width & column thresholds (must guarantee 2+ columns for default 1000px sheet!)
  assert.equal(milaerno.computeSheetWidth(22), 1000);
  assert.equal(milaerno.computeSheetWidth(35), 1500);
  assert.equal(milaerno.computeSheetWidth(70), 2000);
  assert.equal(milaerno.computeSheetWidth(150), 2500);
  assert.equal(milaerno.computeSheetWidth(300), 2900);
  assert.equal(milaerno.computeSheetWidth(500), 3400);

  assert.equal(milaerno.computeGridColumns(700), 1);
  assert.equal(milaerno.computeGridColumns(1000), 2);
  assert.equal(milaerno.computeGridColumns(1500), 3);
  assert.equal(milaerno.computeGridColumns(2000), 4);
  assert.equal(milaerno.computeGridColumns(2500), 5);
  assert.equal(milaerno.computeGridColumns(2900), 6);
  assert.equal(milaerno.computeGridColumns(3400), 7);

  // Verify generated CSS uses explicit 2-column grid for 1000px default width
  assert.ok(
    html.includes('grid-template-columns: repeat(2, 450px);'),
    'Default 1000px MilAerno CSS must render 2 columns of 450px cards'
  );
  // Verify embedded controller computeCols matches computeGridColumns
  const colsFn = new Function(`
    const CARD_W = ${milaerno.CARD_WIDTH};
    const CARD_GAP = ${milaerno.CARD_GAP};
    const GRID_PAD_X = ${milaerno.GRID_PAD_X};
    return ${controllerCode.match(/function computeCols\([\s\S]*?\n\s*\}/)[0]};
  `)();
  for (const w of [700, 1000, 1500, 2000, 2500, 2900, 3400]) {
    assert.equal(colsFn(w), milaerno.computeGridColumns(w), `Controller computeCols(${w}) mismatch`);
  }
}

function testI18nAndDocs() {
  // 1. lang.json consistency across all 9 languages
  const langJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'lang.json'), 'utf8'));
  const baseKeys = Object.keys(langJson.zh).sort();
  for (const code of EXPECTED_LANGS) {
    assert.ok(langJson[code], `Missing language ${code} in lang.json`);
    assert.deepEqual(Object.keys(langJson[code]).sort(), baseKeys, `Key mismatch in lang.json for ${code}`);
    assert.ok(
      !JSON.stringify(langJson[code]).includes('Authorzation'),
      `Typo "Authorzation" still present in lang.json (${code})`
    );
  }

  // 2. All 9 locales exist for usage/docs/guide and usage/docs/milkloud, and all #anchors resolve
  let checkedAnchors = 0;
  for (const docType of ['guide', 'milkloud']) {
    for (const code of EXPECTED_LANGS) {
      const mdPath = path.join(ROOT, 'usage/docs', docType, `${code}.md`);
      assert.ok(fs.existsSync(mdPath), `Missing localized doc: ${mdPath}`);
      const md = fs.readFileSync(mdPath, 'utf8');
      assert.ok(md.trim().length > 200, `Doc too short: ${mdPath}`);

      const headings = new Set();
      for (const line of md.split('\n')) {
        const m = line.match(/^#{1,4}\s+(.+)$/);
        if (m) headings.add(slugifyHeading(m[1]));
      }

      for (const m of md.matchAll(/\]\(#([^)]+)\)/g)) {
        const anchor = decodeURIComponent(m[1]);
        assert.ok(
          headings.has(anchor),
          `Broken anchor #${anchor} in usage/docs/${docType}/${code}.md (available: ${[...headings].join(', ')})`
        );
        checkedAnchors += 1;
      }
    }
  }

  // 3. index.html dist assets, manifest, version.json, anti-cache checks, and split locale files
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(!indexHtml.includes('oiiaiooiiiai'), 'Unstamped cache-busting placeholder in index.html');
  assert.ok(!indexHtml.includes('__MC_ASSETS_MANIFEST__'), 'Unreplaced manifest placeholder in index.html');
  assert.ok(!indexHtml.includes('__MC_BUILD_VERSION__'), 'Unreplaced build version placeholder in index.html');
  assert.ok(!indexHtml.includes('__MC_INLINE_CSS__'), 'Unreplaced inline CSS placeholder in index.html');
  assert.ok(!indexHtml.includes('__MC_INLINE_LANG_DATA__'), 'Unreplaced inline lang placeholder in index.html');
  assert.ok(!indexHtml.includes('__MC_APP_JS_HASH__'), 'Unreplaced app JS hash placeholder in index.html');
  for (const m of indexHtml.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const inlineCode = m[1].trim();
    if (inlineCode) {
      assert.doesNotThrow(() => new Function(inlineCode), `Inline <script> syntax error in index.html: ${inlineCode.slice(0, 80)}`);
    }
  }
  assert.ok(!indexHtml.includes('<script async src="https://www.googletagmanager.com'), 'GA script must be deferred so it does not stall load in China');
  assert.ok(!indexHtml.includes('?ver=!##'), 'Broken # fragment cache-buster found in index.html');
  assert.ok(!indexHtml.includes('layui.js') && !indexHtml.includes('layui.css'), 'Heavy Layui still loaded in index.html');
  assert.ok(!indexHtml.includes('sql-wasm.js'), 'sql-wasm.js should be lazy-loaded, not in index.html');

  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const htmlVerMatch = indexHtml.match(/window\.__MC_VERSION__="([0-9a-f]+)";/);
  assert.ok(htmlVerMatch, 'Missing window.__MC_VERSION__ in index.html');
  assert.equal(htmlVerMatch[1], versionJson.v, 'index.html __MC_VERSION__ must match version.json');

  for (const m of indexHtml.matchAll(/(?:src|href)="(\.\/[^"?#]+)/g)) {
    const assetPath = path.join(ROOT, m[1]);
    assert.ok(fs.existsSync(assetPath), `index.html references missing asset: ${m[1]}`);
  }

  const manifestMatch = indexHtml.match(/window\.__MC_ASSETS__=(\{[^;]+\});/);
  assert.ok(manifestMatch, 'Missing window.__MC_ASSETS__ manifest in index.html');
  const manifest = JSON.parse(manifestMatch[1]);
  const checkAssetUrl = (label, url) => {
    assert.equal(typeof url, 'string', `Manifest asset "${label}" must be a string URL`);
    assert.ok(/\?v=[0-9a-f]+$/.test(url), `Manifest asset "${label}" must have clean ?v=<hex> hash: ${url}`);
    assert.ok(!url.includes('#'), `Manifest asset "${label}" must not contain # fragment: ${url}`);
    const rel = url.replace(/^\.\//, '').split('?')[0];
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Manifest asset "${label}" missing: ${rel}`);
  };
  for (const [k, val] of Object.entries(manifest)) {
    if (k === 'lang' && val && typeof val === 'object') {
      for (const code of EXPECTED_LANGS) {
        checkAssetUrl(`lang.${code}`, val[code]);
      }
    } else {
      checkAssetUrl(k, val);
    }
  }

  // Verify usage/*.html have cache-busting query hashes on viewer assets and docs
  for (const htmlName of ['usage.html', 'milkloud.html', 'zh.html', 'ja.html']) {
    const html = fs.readFileSync(path.join(ROOT, 'usage', htmlName), 'utf8');
    assert.ok(/href="\.\/viewer\.css\?v=[0-9a-f]+"/.test(html), `Missing ?v= hash on viewer.css in usage/${htmlName}`);
    assert.ok(/src="\.\/viewer\.js\?v=[0-9a-f]+"/.test(html), `Missing ?v= hash on viewer.js in usage/${htmlName}`);
    assert.ok(/data-docs-ver="[0-9a-f]+"/.test(html), `Missing data-docs-ver in usage/${htmlName}`);
  }

  // Verify minified dist bundles compile cleanly as valid JS, and bundled compact constants match js/constant.js 100%
  for (const distFile of ['js/dist/app.min.js', 'js/dist/render-milaerno.min.js', 'js/dist/render-canvas.min.js']) {
    const code = fs.readFileSync(path.join(ROOT, distFile), 'utf8');
    assert.doesNotThrow(() => new Function(code), `Minified bundle has syntax error: ${distFile}`);
  }
  {
    const appCode = fs.readFileSync(path.join(ROOT, 'js/dist/app.min.js'), 'utf8');
    const firstStmt = appCode.split(';\n')[0];
    const sb = { globalThis: {} };
    sb.globalThis = sb;
    vm.runInNewContext(firstStmt, sb);
    const origConstants = loadConstantsMap();
    assert.deepEqual(
      JSON.parse(JSON.stringify(sb.constants)),
      JSON.parse(JSON.stringify(origConstants)),
      'Bundled compact constants must losslessly match js/constant.js'
    );
    assert.ok(appCode.includes('renderMilAerno'), 'app.min.js must bundle renderMilAerno so generation needs 0 extra JS requests');
  }

  // Verify minified CSS relative url(...) paths resolve relative to js/dist/
  const minCss = fs.readFileSync(path.join(ROOT, 'js/dist/app.min.css'), 'utf8');
  for (const m of minCss.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const rawUrl = m[1];
    if (/^(data:|https?:)/i.test(rawUrl)) continue;
    const resolved = path.resolve(ROOT, 'js/dist', rawUrl);
    assert.ok(fs.existsSync(resolved), `js/dist/app.min.css broken relative url(): ${rawUrl}`);
  }

  // Verify split locale files match lang.json
  for (const code of EXPECTED_LANGS) {
    const splitPath = path.join(ROOT, 'lang', `${code}.json`);
    assert.ok(fs.existsSync(splitPath), `Missing split locale file lang/${code}.json`);
    assert.deepEqual(JSON.parse(fs.readFileSync(splitPath, 'utf8')), langJson[code]);
  }

  // 4. Privacy check: ensure no private reference repo names leaked into public code/docs
  const scanDirs = ['js/calc', 'usage/docs', 'docs', 'tests'];
  const scanFiles = [
    'README.md',
    'README.zh-TW.md',
    'README.en.md',
    'README.ja.md',
    'index.html',
    'index.model.html',
    'new_ui.js',
    'js/cha_newui.js',
    'js/i18n.js',
    'js/rain.js',
    'usage/viewer.js',
    'usage/README.md'
  ];

  const checkTextForLeaks = (relPath, content) => {
    assert.ok(!/milthm_unpack|milthm-archive/i.test(content), `Private reference leaked in ${relPath}`);
  };

  for (const rel of scanFiles) {
    const abs = path.join(ROOT, rel);
    if (fs.existsSync(abs)) checkTextForLeaks(rel, fs.readFileSync(abs, 'utf8'));
  }

  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|cjs|md|html|css|json)$/i.test(entry.name)) {
        const rel = path.relative(ROOT, full);
        if (rel === 'tests/calc.test.cjs') continue;
        checkTextForLeaks(rel, fs.readFileSync(full, 'utf8'));
      }
    }
  };
  for (const d of scanDirs) walk(path.join(ROOT, d));

  return checkedAnchors;
}

(async () => {
  const constantsMap = loadConstantsMap();
  testRealityFormulas();
  testJsonExtractionAndParsing(constantsMap);
  testAssetsUtilities(constantsMap);
  await testParsers(constantsMap);
  testMilAernoGenerator(constantsMap);
  const checkedAnchors = testI18nAndDocs();
  console.log(
    `PASS: reality V3 & inverse formulas, ${Object.keys(constantsMap).length} constants loaded, ` +
      `SQLite/PNG/XML/prefs/reg parsers, MilAerno XSS/JS safety, 9-language i18n, ${checkedAnchors} doc anchors, privacy check`
  );
})().catch(err => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
