/**
 * @fileoverview Entry point & public compatibility facade for MilthmCalc.
 *
 * Orchestrates modular calculator components (`js/calc/*`) with on-demand lazy
 * loading for heavy assets (`constant.js`, `sql-wasm.js`, `render-milaerno`,
 * `render-canvas`, `tips.txt`) so initial homepage load stays minimal.
 */
(function (root) {
  'use strict';

  const UPDATED_AT = 'Updated at 2026.12.13 (UTC+8)';
  const VERSION = 10;
  const RELOAD_GUARD_KEY = 'milthmCalc.reloadedVersion';

  function cleanupLegacyServiceWorkers() {
    try {
      if (typeof navigator !== 'undefined' && navigator.serviceWorker?.getRegistrations) {
        navigator.serviceWorker
          .getRegistrations()
          .then(regs => regs.forEach(reg => reg.unregister().catch(() => {})))
          .catch(() => {});
      }
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        caches
          .keys()
          .then(keys =>
            keys.forEach(key => {
              if (/offline-cache/i.test(key)) caches.delete(key).catch(() => {});
            })
          )
          .catch(() => {});
      }
    } catch {
      // Ignore restricted environments.
    }
  }

  function stripCacheBustParam() {
    try {
      if (typeof window === 'undefined' || !window.history?.replaceState) return;
      const url = new URL(window.location.href);
      if (!url.searchParams.has('_v')) return;
      url.searchParams.delete('_v');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {
      // Ignore History API restrictions.
    }
  }

  async function checkForAppUpdate() {
    try {
      if (typeof window === 'undefined' || !/^https?:$/i.test(window.location.protocol)) return;
      const currentVersion = String(root.__MC_VERSION__ || '').trim();
      if (!currentVersion || currentVersion === '__MC_BUILD_VERSION__') return;

      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const payload = await res.json();
      const latestVersion = String(payload?.v || '').trim();
      if (!latestVersion || latestVersion === currentVersion) {
        stripCacheBustParam();
        return;
      }

      let lastReloaded = '';
      try {
        lastReloaded = sessionStorage.getItem(RELOAD_GUARD_KEY) || '';
      } catch {
        // Ignore storage errors.
      }
      if (lastReloaded === latestVersion) return;

      try {
        sessionStorage.setItem(RELOAD_GUARD_KEY, latestVersion);
      } catch {
        // Ignore storage errors.
      }

      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('_v', latestVersion);
      window.location.replace(nextUrl.toString());
    } catch {
      // Non-fatal offline or local dev fallback.
    }
  }

  const ns = root.MilthmCalc || {};
  const realityMod = ns.reality;
  const assetsMod = ns.assets;
  const parsersMod = ns.parsers;
  const renderDom = ns.renderDom;

  if (!realityMod || !assetsMod || !parsersMod || !renderDom) {
    console.error('[MilthmCalc] Missing required js/calc/* core modules.');
    return;
  }

  const state = {
    parsed: {},
    items: [],
    username: '',
    nickname: '',
    userID: '',
    average: 0,
    averageTruncated: 0,
    historyTrend: null,
    historyScores: null,
    historyBestItems: null
  };

  function getAssetUrl(key, fallback) {
    const manifest = root.__MC_ASSETS__;
    return (manifest && manifest[key]) || fallback;
  }

  function getConstantsMap() {
    if (typeof root.constants !== 'undefined' && root.constants) return root.constants;
    // `constants` may also be declared via top-level `const` in standalone `js/constant.js`.
    return typeof constants !== 'undefined' && constants ? constants : {};
  }

  async function ensureConstantsLoaded() {
    const existing = getConstantsMap();
    if (Object.keys(existing).length > 0) return existing;
    await assetsMod.loadScriptOnce(getAssetUrl('constant', './js/constant.js'));
    return getConstantsMap();
  }

  async function ensureMilAernoRenderer() {
    if (!root.MilthmCalc?.renderMilAerno) {
      await assetsMod.loadScriptOnce(getAssetUrl('milaerno', './js/calc/render-milaerno.js'));
    }
    if (!root.MilthmCalc?.renderMilAerno) {
      throw new Error('Failed to load MilAerno renderer');
    }
    return root.MilthmCalc.renderMilAerno;
  }

  async function ensureCanvasRenderer() {
    if (!root.MilthmCalc?.renderCanvas) {
      await assetsMod.loadScriptOnce(getAssetUrl('canvas', './js/calc/render-canvas.js'));
    }
    if (!root.MilthmCalc?.renderCanvas) {
      throw new Error('Failed to load Canvas renderer');
    }
    return root.MilthmCalc.renderCanvas;
  }

  function notifyUser(message, options) {
    if (typeof root.layer?.msg === 'function') {
      root.layer.msg(message, options);
    } else {
      alert(message);
    }
  }

  function syncLegacyGlobals() {
    root.extractedFields = state.parsed;
    root.processedItems = state.items;
    root.username = state.username;
    root.Nickname = state.nickname;
    root.userID = state.userID;
    root.average = state.average;
    root.average1 = state.averageTruncated;
    root.dataurlt = state.historyTrend;
    root.datas = state.historyScores;
    root.items = state.historyBestItems;
  }

  /**
   * Parses JSON from `#inputData`, updates state, and renders player info + DOM cards.
   * Lazily loads `js/constant.js` on first invocation.
   */
  async function processData() {
    const inputEl = document.getElementById('inputData');
    if (!inputEl) return false;

    const rawText = String(inputEl.value || '').trim();
    if (!rawText) {
      notifyUser('请先粘贴存档 JSON 或上传存档文件 / Please paste save JSON or upload a save file.');
      return false;
    }

    const constantsMap = await ensureConstantsLoaded();
    const result = realityMod.parseCalculatorData(rawText, constantsMap);

    if (result.items.length === 0 && !result.username && !result.nickname && !result.userID) {
      notifyUser('未解析到有效的存档数据，请检查内容格式 / No valid save data found. Please check input format.', {
        icon: 2
      });
      return false;
    }

    state.parsed = result.parsed;
    state.items = result.items;
    state.username = result.username;
    state.nickname = result.nickname;
    state.userID = result.userID;
    state.average = result.average;
    state.averageTruncated = result.averageTruncated;
    syncLegacyGlobals();

    renderDom.renderUserInfo(state.username, state.averageTruncated);
    renderDom.renderCardGrid(state.items);

    inputEl.value = JSON.stringify(state.parsed);

    if (typeof root.initUpload === 'function') {
      try {
        root.initUpload();
      } catch (err) {
        console.warn('[MilthmCalc] initUpload failed:', err);
      }
    }
    return true;
  }

  /**
   * Handles a `data.db` play-history database: generates PlayerFile JSON,
   * updates calculator view, and exports the Reality trend + radar chart.
   */
  async function handleHistoryDatabase(rawScores) {
    const constantsMap = await ensureConstantsLoaded();
    const enrichedScores = realityMod.enrichHistoryScores(rawScores, constantsMap);
    const { history, bestItems } = realityMod.calculateRealityHistory(enrichedScores);
    const username = enrichedScores[0]?.username || 'Unknown Player';
    const playerFile = realityMod.scoresToPlayerFile(enrichedScores, username, constantsMap);

    state.historyTrend = history;
    state.historyScores = enrichedScores;
    state.historyBestItems = bestItems;
    syncLegacyGlobals();

    const inputEl = document.getElementById('inputData');
    if (inputEl) inputEl.value = JSON.stringify(playerFile);
    await processData();

    alert(
      '注意：data.db 内只包含您将 Milthm 更新至 3.2 版本之后的游玩记录，且无法区分是否为 v3 (Milthm 4.0) 成绩，可能不准确，建议上传 saves.db。\n\n' +
        'Note: data.db only contains play records after updating Milthm to 3.2 and may not distinguish V3 (Milthm 4.0) scores. Uploading saves.db is recommended.'
    );

    if (history.length > 0) {
      const renderCanvas = await ensureCanvasRenderer();
      await renderCanvas.downloadHistoryChart(history, enrichedScores, bestItems);
    }
  }

  /**
   * Processes a user-selected file from `#fileupLoad`.
   */
  async function handleFileInputChange(event) {
    const input = event.target;
    const file = input?.files?.[0];
    if (!file) return;

    const loadIndex =
      typeof root.layer?.load === 'function' ? root.layer.load(1, { shade: [0.1, '#fff'] }) : null;

    try {
      const parsedFile = await parsersMod.parseUploadedFile(file, {
        onStatus: msg => notifyUser(msg)
      });

      if (parsedFile.kind === 'history') {
        await handleHistoryDatabase(parsedFile.scores);
      } else if (parsedFile.jsonText) {
        const inputEl = document.getElementById('inputData');
        if (inputEl) inputEl.value = parsedFile.jsonText;
        await processData();
      }
    } catch (error) {
      console.error('[MilthmCalc] Failed to parse uploaded file:', error);
      notifyUser(error?.message || '处理文件时出错，请检查文件格式是否正确。', { icon: 2 });
    } finally {
      if (loadIndex !== null && typeof root.layer?.close === 'function') {
        root.layer.close(loadIndex);
      } else if (typeof root.layer?.closeAll === 'function') {
        root.layer.closeAll('loading');
      }
      input.value = '';
    }
  }

  async function ensureParsedDataReady() {
    if (state.items.length > 0) return true;
    const rawInput = String(document.getElementById('inputData')?.value || '').trim();
    if (rawInput) {
      const ok = await processData();
      if (ok && state.items.length > 0) return true;
    }
    notifyUser('请先上传存档或解析有效成绩数据后再生成图像 / Please upload or parse valid save data first.', {
      icon: 2
    });
    return false;
  }

  /**
   * Opens the MilAerno interactive score sheet (lazy-loading renderer + needed covers only).
   * Pre-opens the real same-origin `./milaerno.html` page synchronously inside the click
   * gesture so Safari, iOS, WeChat/QQ WebViews, and strict browsers never block the tab.
   */
  async function downloadImage() {
    if (state.items.length === 0) {
      const ok = await ensureParsedDataReady();
      if (!ok) return;
    }

    const sheetToken = `ml_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    let targetWindow = null;
    try {
      targetWindow = window.open(`./milaerno.html?id=${encodeURIComponent(sheetToken)}`, '_blank');
    } catch {
      targetWindow = null;
    }

    renderDom.setGeneratingIndicator(true);
    try {
      const [constantsMap, renderMilAerno] = await Promise.all([
        ensureConstantsLoaded(),
        ensureMilAernoRenderer()
      ]);
      const settings = renderDom.readExportSettings();
      const rawInput = document.getElementById('inputData')?.value || '';
      const rawUserData = root.data || rawInput;

      await renderMilAerno.openMilAernoSheet({
        allItems: state.items,
        constantsMap,
        settings,
        userInfo: {
          username: state.username,
          nickname: state.nickname,
          userID: state.userID,
          average: state.average,
          averageTruncated: state.averageTruncated
        },
        rawUserData,
        updatedText: UPDATED_AT,
        targetWindow,
        sheetToken,
        preOpened: true,
        onProgress: renderDom.setProgressMessage
      });
      renderDom.setProgressMessage('完成');
    } catch (error) {
      if (targetWindow && !targetWindow.closed) {
        try {
          targetWindow.close();
        } catch {
          // Ignore close errors.
        }
      }
      console.error('[MilthmCalc] Failed to generate MilAerno sheet:', error);
      notifyUser(`生成图像失败：${error?.message || error}`, { icon: 2 });
    } finally {
      renderDom.setGeneratingIndicator(false);
    }
  }

  /**
   * Generates and downloads the legacy Canvas score sheet.
   */
  async function archiveDownloadImage() {
    if (!(await ensureParsedDataReady())) return;
    renderDom.setGeneratingIndicator(true);
    try {
      const [, renderCanvas] = await Promise.all([
        ensureConstantsLoaded(),
        ensureCanvasRenderer()
      ]);
      const settings = renderDom.readExportSettings();
      const rawInput = document.getElementById('inputData')?.value || '';
      const rawUserData = root.data || rawInput;

      await renderCanvas.downloadLegacySheet({
        allItems: state.items,
        settings,
        userInfo: {
          username: state.username,
          nickname: state.nickname,
          userID: state.userID,
          average: state.average,
          averageTruncated: state.averageTruncated
        },
        rawUserData,
        updatedText: UPDATED_AT,
        onProgress: renderDom.setProgressMessage
      });
    } catch (error) {
      console.error('[MilthmCalc] Failed to generate legacy canvas sheet:', error);
      notifyUser(`生成旧版图像失败：${error?.message || error}`, { icon: 2 });
    } finally {
      renderDom.setGeneratingIndicator(false);
    }
  }

  function changeColumns(delta) {
    renderDom.updateColumns(delta, state.items);
  }

  function upl() {
    document.getElementById('fileupLoad')?.click();
  }

  async function geturltc() {
    if (!state.historyTrend || !state.historyScores) {
      alert('未找到 data.db 数据 / No data.db history loaded.');
      return;
    }
    const renderCanvas = await ensureCanvasRenderer();
    await renderCanvas.downloadHistoryChart(
      state.historyTrend,
      state.historyScores,
      state.historyBestItems || []
    );
  }

  function init() {
    cleanupLegacyServiceWorkers();
    checkForAppUpdate();

    if (typeof window !== 'undefined') {
      window.addEventListener('pageshow', event => {
        if (event.persisted) checkForAppUpdate();
      });
    }

    renderDom.initGrid();

    const fileInput = document.getElementById('fileupLoad');
    if (fileInput) {
      fileInput.addEventListener('change', handleFileInputChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  root.MilthmCalc = Object.assign(ns, {
    version: VERSION,
    updatedAt: UPDATED_AT,
    state,
    processData,
    downloadImage,
    archiveDownloadImage,
    changeColumns,
    upl,
    geturltc
  });

  root.cha_newui_js_ver = VERSION;
  root.Updated = UPDATED_AT;
  root.reality = realityMod.calculateReality;
  root.curlt = realityMod.calculateBest20Average;
  root.findScore = realityMod.findTargetScore;
  root.extractJSON = realityMod.extractJsonObject;
  root.processData = processData;
  root.changeColumns = changeColumns;
  root.upl = upl;
  root.downloadImage = downloadImage;
  root.archiveDownloadImage = archiveDownloadImage;
  root.loadImage_nya = downloadImage;
  root.achive_loadImage_nya = archiveDownloadImage;
  root.geturltc = geturltc;
  root.songNameToCssClass = assetsMod.songNameToCssClass;
  root.loadImageCSS = () => assetsMod.loadImageStylesheet('./images.css');
})(typeof globalThis !== 'undefined' ? globalThis : this);
