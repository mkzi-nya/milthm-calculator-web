/**
 * @fileoverview Interactive MilAerno HTML score-sheet generator and ultra-fast
 * native Canvas 2D PNG exporter.
 *
 * Performance architecture:
 * - Zero base64 bloating in the HTML document: uses direct cached `./jpgs/` URLs
 *   with `<base href>` so the new tab opens instantly (~25 KB HTML vs ~3 MB).
 * - Zero `backdrop-filter` per-card compositing storms and `#hidden-json` hidden
 *   from screen layout (`@media print` only) for 60 FPS scrolling & slider dragging.
 * - Zero external CDN (`html-to-image` removed): "Save Image" renders directly to
 *   an offscreen HiDPI Canvas 2D reusing already-decoded DOM images and exports via
 *   `canvas.toBlob` + `new Blob([pngBlob, userdataBytes])` in ~100-250 ms across
 *   Chrome, Edge, Firefox, Safari, iOS, and Huawei browsers.
 */
(function (root, factory) {
  const realityMod =
    typeof module === 'object' && module.exports
      ? require('./reality.js')
      : root.MilthmCalc && root.MilthmCalc.reality;
  const assetsMod =
    typeof module === 'object' && module.exports
      ? require('./assets.js')
      : root.MilthmCalc && root.MilthmCalc.assets;
  const api = factory(realityMod, assetsMod);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.renderMilAerno = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (realityMod, assetsMod) {
  'use strict';

  const BACKGROUND_COUNT = 16;
  const BACKGROUND_COUNT_APRIL_FOOLS = 4;

  const SHEET_TEXT_DEFAULTS = Object.freeze({
    zh: {
      titlePrefix: '查分结果',
      saveImage: '保存图片',
      savingImage: '正在导出 PNG...',
      settingsHeader: '设置 / 操作',
      changeBg: '换一张背景',
      compatibleMode: '兼容模式',
      printPage: '打印页面',
      copyData: '复制用户数据',
      scaleLabel: '图片缩放',
      widthLabel: '图片宽度',
      bgDarken: '背景暗化',
      bgWarning: '*太明亮的背景可能会影响查分图的显示效果',
      compatibleTip: '如果出现 AP / R 分数显示成渐变方块一类的问题，可以尝试打开 "兼容模式"。',
      resizeTip: '你可以试试改变图片缩放或宽度来适应自己的需求 / 方便设备截图。',
      feedbackPrefix: '若出现问题可将查分结果图或问题描述发送至',
      feedbackLink: '交流群',
      feedbackSuffix: '询问。',
      downloadingAlert: '正在导出中，请稍候...',
      saveFailedPrefix: '保存图片失败 xwx\n可以尝试 "打印页面" 或截图页面。\nerror: ',
      copiedAlert: '用户数据已复制！',
      copyFailedAlert: '复制失败，请手动复制。'
    },
    en: {
      titlePrefix: 'Score Sheet',
      saveImage: 'Save Image',
      savingImage: 'Exporting PNG...',
      settingsHeader: 'Settings / Actions',
      changeBg: 'Switch Background',
      compatibleMode: 'Compatible Mode',
      printPage: 'Print Page',
      copyData: 'Copy User Data',
      scaleLabel: 'Scale',
      widthLabel: 'Width',
      bgDarken: 'Background Dimming',
      bgWarning: '*A bright background may reduce readability of the score sheet.',
      compatibleTip: 'If AP / R scores render as gradient boxes, try enabling "Compatible Mode".',
      resizeTip: 'Adjust scale or width to fit your screen or take cleaner screenshots.',
      feedbackPrefix: 'If you encounter issues, feel free to share your screenshot in our ',
      feedbackLink: 'Community Group',
      feedbackSuffix: '.',
      downloadingAlert: 'Export in progress...',
      saveFailedPrefix: 'Failed to save image.\nTry "Print Page" or taking a screenshot.\nerror: ',
      copiedAlert: 'User data copied to clipboard!',
      copyFailedAlert: 'Copy failed. Please copy manually.'
    },
    ja: {
      titlePrefix: 'スコアシート',
      saveImage: '画像を保存',
      savingImage: 'PNG を書き出し中...',
      settingsHeader: '設定 / 操作',
      changeBg: '背景を変更',
      compatibleMode: '互換モード',
      printPage: 'ページを印刷',
      copyData: 'ユーザーデータをコピー',
      scaleLabel: '拡大率',
      widthLabel: '画像幅',
      bgDarken: '背景の暗さ',
      bgWarning: '*背景が明るすぎると見づらくなる場合があります',
      compatibleTip: 'AP / R スコアが四角く潰れる場合は「互換モード」を有効にしてください。',
      resizeTip: '拡大率や幅を調整して見やすくすることができます。',
      feedbackPrefix: '問題が発生した場合は',
      feedbackLink: 'コミュニティ',
      feedbackSuffix: 'までお問い合わせください。',
      downloadingAlert: '書き出し中です...',
      saveFailedPrefix: '画像の保存に失敗しました。\n「ページを印刷」またはスクリーンショットをお試しください。\nerror: ',
      copiedAlert: 'ユーザーデータをコピーしました！',
      copyFailedAlert: 'コピーに失敗しました。'
    }
  });

  function getSheetLabels(lang) {
    const code = String(lang || 'zh').toLowerCase();
    if (code.startsWith('zh')) return SHEET_TEXT_DEFAULTS.zh;
    if (code.startsWith('ja')) return SHEET_TEXT_DEFAULTS.ja;
    return SHEET_TEXT_DEFAULTS.en;
  }

  const CARD_WIDTH = 450;
  const CARD_HEIGHT = 136;
  const CARD_GAP = 30;
  const GRID_PAD_X = 25;

  /**
   * Computes sheet container width based on total rendered card count.
   * Each preset width cleanly fits N * 450 + (N - 1) * 30 + 2 * 25 px.
   * @param {number} totalCardCount
   * @returns {number}
   */
  function computeSheetWidth(totalCardCount) {
    if (totalCardCount > 480) return 3400;
    if (totalCardCount > 240) return 2900;
    if (totalCardCount > 120) return 2500;
    if (totalCardCount > 60) return 2000;
    if (totalCardCount > 30) return 1500;
    return 1000;
  }

  /**
   * Computes the exact grid column count for a given sheet width.
   * Shared by both the live DOM CSS Grid and the native Canvas 2D PNG exporter
   * so exported images match the on-screen layout 1:1.
   * @param {number} width
   * @returns {number}
   */
  function computeGridColumns(width) {
    const w = Math.max(CARD_WIDTH + GRID_PAD_X * 2, Number(width) || 1000);
    return Math.max(1, Math.floor((w - GRID_PAD_X * 2 + CARD_GAP) / (CARD_WIDTH + CARD_GAP)));
  }

  /**
   * Escapes characters that could break `<script>` or JSON embedding.
   * @param {string} raw
   * @returns {string}
   */
  function escapeScriptTagContent(raw) {
    return String(raw ?? '')
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  }

  function stripHtmlTags(html) {
    return String(html || '')
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');
  }

  /**
   * Builds normalized card view-models shared by both the live DOM HTML
   * and the fast native Canvas 2D PNG exporter.
   */
  function buildCardViewModel(item, index, ctx) {
    const { numberPrefix, aprilFools, averageReality, b20FloorReality, resolveCoverUrls } = ctx;
    const numStr = `${numberPrefix}${index + 1}`;
    const scoreStr = String(item.bestScore ?? 0).padStart(7, '0');
    const acc = `${((Number(item.bestAccuracy) || 0) * 100).toFixed(2)}%`;

    const displayConstant = aprilFools
      ? String(item.yct ?? Number(item.constantv3).toFixed(1))
      : Number(item.constantv3).toFixed(1);

    const displaySingleReality = aprilFools
      ? (Number(item.singleRealityRaw) * 20).toFixed(2)
      : item.singleReality ?? '0.00';

    const ratingPlain = `${item.category} ${displayConstant} > ${displaySingleReality}`;

    const goalScore = realityMod.computeGoalScore(
      item,
      averageReality,
      b20FloorReality,
      aprilFools ? '🐉👃👈😨' : 'No remaining'
    );
    const goalPlain = `>> Goal: ${
      typeof goalScore === 'number' ? String(goalScore).padStart(7, '0') : String(goalScore)
    }`;

    const { iconName, gradeClass } = realityMod.getLevelIconInfo(item);
    const categoryClass = realityMod.normalizeCardCategory(item.category);
    const scoreIsV3 = realityMod.isRecordV3Styled(item);
    const coverUrls = resolveCoverUrls(item.name);

    return {
      numStr,
      name: String(item.name || ''),
      scoreStr,
      acc,
      ratingPlain,
      goalPlain,
      iconName,
      iconUrl: `./jpgs/icons-opt/${iconName}.webp`,
      iconFallbackUrl: `./jpgs/${iconName}.png`,
      gradeClass,
      categoryClass,
      scoreIsV3,
      coverUrl: coverUrls[0] || './jpgs/img-error.webp',
      coverFallbacks: coverUrls.slice(1)
    };
  }

  function renderCardHtml(vm) {
    const songName = assetsMod.escapeHtml(vm.name);
    const ratingHtml = assetsMod.escapeHtml(vm.ratingPlain);
    const goalHtml = assetsMod.escapeHtml(vm.goalPlain);
    const fallbackChain = assetsMod.escapeHtml(vm.coverFallbacks.join('|'));

    return `
  <section class="card">
    <div class="cardcover ${vm.scoreIsV3 ? 'cardcover-v3' : ''}">
      <div class="cardimgcover">
        <img
          src="${assetsMod.escapeHtml(vm.coverUrl)}"
          data-fallbacks="${fallbackChain}"
          onerror="window.__nextImgFallback(this)"
          loading="lazy"
          decoding="async"
          alt=""
          class="cardimg">
      </div>
      <div class="cardbody">
        <p class="cardrank ${vm.scoreIsV3 ? 'rank-v3' : ''}">${assetsMod.escapeHtml(vm.numStr)}</p>
        <div class="cardtext">
          <div class="cardtitle-row">
            <div class="cat-bar ${vm.categoryClass}"></div>
            <h4 class="cardtitle">${songName}</h4>
          </div>
          <div class="gradetext">
            <img
              src="${assetsMod.escapeHtml(vm.iconUrl)}"
              data-fallbacks="${assetsMod.escapeHtml(vm.iconFallbackUrl)}"
              onerror="window.__nextImgFallback(this)"
              decoding="async"
              alt=""
              class="grade">
            <p class="score ${vm.gradeClass}">${vm.scoreStr}</p>
          </div>
          <p class="goaltext">${goalHtml}</p>
          <div class="cardmeta">
            <p class="acclabel">${vm.acc}</p>
            <p class="ratinglabel ${vm.scoreIsV3 ? 'rating-v3' : ''}">${ratingHtml}</p>
          </div>
        </div>
      </div>
    </div>
  </section>`;
  }

  function buildCardsSectionHtml(mainModels, extraModels) {
    const chunks = [];

    mainModels.forEach((vm, index) => {
      if (index === 20) {
        chunks.push(`</aside>
        <div class="split-title">
          <div class="line"></div>
          <h2>OVERFLOW</h2>
          <hr>
        </div>
        <aside class="down">`);
      }
      chunks.push(renderCardHtml(vm));
    });

    if (extraModels.length > 0) {
      chunks.push(`</aside>
        <div class="split-title">
          <div class="line"></div>
          <h2>EXTRAS</h2>
          <hr>
        </div>
        <aside class="down">`);
      extraModels.forEach(vm => chunks.push(renderCardHtml(vm)));
    }

    return `<aside class="down">\n${chunks.join('\n')}\n</aside>`;
  }

  function buildProgressHtml(progress) {
    const renderRow = cat => {
      const p = progress[cat] || { all: 0, ap: 0, fc: 0, cl: 0 };
      return `
        <div class="progress">
          <div class="prog-line ${cat}"></div>
          <p style="color:#efbaff;">AP ${p.ap}</p>
          <p style="color:#84C9FA;">FC ${p.fc}</p>
          <p style="color:#c4c4c4;">CL ${p.cl}</p>
          <p>/ ${p.all}</p>
        </div>`;
    };

    return `
      <div class="progress-container">
        <section>${renderRow('CL')}${renderRow('CB')}</section>
        <section>${renderRow('SK')}${renderRow('DZ')}</section>
      </div>`;
  }

  function buildStylesCss({ width, cols, bgUrl, v3BgUrl, mainBtnBgUrl, v50BgUrl }) {
    const gridCols = Math.max(1, Number(cols) || computeGridColumns(width));
    return `
      @font-face {
        font-family: 'Chill Round';
        src: url('./fonts/dist/chill-round-subset.woff2') format('woff2');
        font-weight: normal;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: 'alimamafangyuanti';
        src: url('./fonts/dist/reality-digits.woff2') format('woff2');
        font-style: normal;
        font-display: swap;
      }
      * {
        box-sizing: border-box;
        border-width: 0;
        border-style: solid;
        margin: 0;
        padding: 0;
        font-family: 'Chill Round', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
      }
      @media print {
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #hidden-json {
          display: block !important;
          font-size: 0.1rem;
          color: #191820;
          max-width: ${width}px;
          margin: auto;
          word-break: break-all;
        }
        .settings, .capture-wrap { display: none !important; }
      }
      body {
        background-color: #191820;
        color: white;
        overflow-y: auto;
        overflow-x: auto;
      }
      main {
        width: 100%;
        min-height: 1778px;
        background-color: rgba(0, 0, 0, 0.6);
      }
      .main-container { min-height: 1778px; }
      #hidden-json { display: none; }
      .bg {
        background-image: url("${bgUrl}");
        background-size: cover;
        min-height: 1778px;
        background-position: center;
        width: ${width}px;
        margin: auto;
        will-change: transform;
      }
      .top { background-size: cover; background-position: center; }
      .avatar {
        border-radius: 999px;
        position: relative;
        user-select: none;
        width: 80px;
        height: 80px;
        box-shadow: 0 0 15px rgba(12, 12, 20, 0.384), 0 10px 15px rgba(15, 15, 22, 0.18);
      }
      .avatar-container { display: flex; flex-direction: row-reverse; height: 100%; }
      .reality { display: flex; align-items: center; justify-content: flex-end; }
      button:disabled, button:disabled:hover {
        color: #9F9FA2;
        border-color: #56555A;
        cursor: not-allowed;
        background-color: #121017;
      }
      .name-reality {
        margin-right: 20px;
        text-align: right;
        display: flex;
        flex-direction: column;
        justify-content: space-evenly;
        font-size: 0.9em;
        word-break: break-all;
      }
      .name {
        line-height: 1.5em;
        font-size: 1.5em;
        max-width: calc(${width}px - 550px);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .topmain { display: flex; justify-content: space-between; }
      .down {
        padding: 10px ${GRID_PAD_X}px;
        display: grid;
        grid-template-columns: repeat(${gridCols}, ${CARD_WIDTH}px);
        gap: ${CARD_GAP}px;
        justify-content: center;
        align-items: start;
        justify-items: start;
      }
      .hidden { display: none; }
      h1 { font-weight: normal; font-size: 2.5em; margin-bottom: 0.3em; }
      .reality-content {
        padding: 3.8px 10px;
        color: black;
        background-color: #fff;
        border-radius: 999px;
      }
      .reality-text {
        font-size: 1.3em;
        margin-left: 13px;
        font-weight: 600;
        font-family: 'alimamafangyuanti';
      }
      .star { position: absolute; top: 58px; user-select: none; left: 0; width: 80px; }
      .reality-v3 {
        background: url("${v3BgUrl}") center/cover;
        text-shadow: 1px 1px 0 #00000081;
        box-shadow: 0 0 14px #6945f7;
        color: white;
      }
      .reality-v50 {
        background: url("${v50BgUrl}") center/cover;
        text-shadow: 1px 1px 0 #00000081;
        box-shadow: 0 0 14px rgba(255, 70, 70, 0.77);
        color: white;
      }
      .capture-wrap {
        display: flex;
        justify-content: center;
        align-items: center;
        margin: 10px;
      }
      #capture {
        transition: border 0.2s, box-shadow 0.2s, filter 0.2s;
        background: url("${mainBtnBgUrl}") center/cover;
        border: 2px solid #8378B4;
        box-shadow: 0 5px 10px #a19bdb55;
        position: relative;
        width: 600px;
        height: 100px;
      }
      #capture:hover {
        border-color: rgb(161, 153, 238);
        filter: brightness(1.18);
        box-shadow: 0 5px 10px rgba(188, 155, 219, 0.33);
      }
      .texts { line-height: 1.7em; padding-left: 0.2em; }
      .cover {
        padding: 40px 40px 20px;
        background: linear-gradient(to top, #0000 0%, #000B 100%);
        width: 100%;
        position: relative;
      }
      .bottom { max-width: calc(100% - 250px); }
      .card {
        border-radius: 25px;
        contain: layout style paint;
      }
      .cardcover {
        display: flex;
        padding: 10px;
        align-items: center;
        width: 450px;
        height: 136px;
        border-radius: 23px;
        background-color: rgba(42, 42, 58, 0.90);
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 5px 8px rgba(11, 20, 51, 0.45);
      }
      .cardcover-v3 {
        background-color: rgba(42, 41, 72, 0.90);
        border-color: rgba(168, 158, 255, 0.14);
      }
      .cardimgcover {
        display: block;
        width: 204px;
        height: 115px;
        margin-right: 8px;
        border-radius: 15px;
        overflow: hidden;
        background: #232234;
        flex-shrink: 0;
      }
      .cardimg {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        user-select: none;
      }
      .cardbody { position: relative; flex: 1; min-width: 0; }
      .cardrank {
        text-align: right;
        position: absolute;
        right: 0;
        top: 6px;
        color: #dde3ffc9;
      }
      .cardrank.rank-v3 { color: #cbbeffee; }
      .cardtext { color: white; padding: 5px 5px 5px 0; width: 205px; }
      .cardtitle-row {
        display: flex;
        align-items: center;
        padding-bottom: 9px;
        position: relative;
      }
      .cat-bar {
        width: 6px;
        height: 18px;
        border-radius: 5px;
        margin: 0 5px 0 8px;
        flex-shrink: 0;
      }
      .cardtitle {
        font-weight: normal;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        padding-right: 2em;
      }
      .grade { max-width: 50px; height: 46px; object-fit: contain; margin: -8px -10px -10px -10px; user-select: none; }
      .gradetext {
        font-size: 2em;
        display: flex;
        align-items: center;
        margin: 0 0 5px 5px;
      }
      .score { padding-left: 10px; }
      .goaltext { margin: 0 0 5px 9px; font-size: 0.9em; color: #dde3ffc9; }
      .cardmeta {
        display: flex;
        justify-content: space-between;
        margin: 10px 8px 0 8px;
        align-items: center;
        font-size: 0.85em;
      }
      .acclabel { color: #ffffffd7; }
      .ratinglabel { text-align: right; color: #ffffffd7; font-size: 1em; }
      .ratinglabel.rating-v3 { color: #9ac9ff; }
      a { text-decoration: none; color: #7fa1ff; }
      .R {
        color: #969BFA;
        background: linear-gradient(0deg, #9A6EFA, #92C5FA);
        background-clip: text;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .FC { color: white; }
      .AP {
        color: #BFA0FC;
        background: linear-gradient(0deg, #A174FA, #E4D7FE);
        background-clip: text;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .AP-compatible {
        color: #BFA0FC;
        background: transparent;
        background-clip: unset;
        -webkit-background-clip: unset;
        -webkit-text-fill-color: #BFA0FC;
      }
      .R-compatible {
        color: #969BFA;
        background: transparent;
        background-clip: unset;
        -webkit-background-clip: unset;
        -webkit-text-fill-color: #969BFA;
      }
      .CB { background: linear-gradient(45deg, #6479f1, #9567e9); }
      .CL { background: linear-gradient(45deg, #727272, #d3d3d3); }
      .DZ { background: linear-gradient(45deg, #93dbdb, #b2b5c5); }
      .SK { background: linear-gradient(45deg, #6584e2, #9cb8ec); }
      .UN { background: linear-gradient(45deg, #1a1da7, #4d77ec); }
      .SP { background: linear-gradient(45deg, #FFF, #FFF); }
      footer {
        padding: 30px 20px 20px;
        color: #ffffffc5;
        text-align: center;
        background: linear-gradient(to bottom, #0000 0%, #000B 100%);
      }
      .split-title {
        margin: 20px 40px;
        display: flex;
        align-items: center;
        color: #d1d8ff;
      }
      .line {
        border: 3px solid #d1d8ff;
        background-color: #d1d8ff;
        width: 0;
        height: 25px;
        border-radius: 100px;
      }
      .split-title h2 { font-weight: normal; margin-right: 10px; padding-left: 7px; }
      .split-title hr {
        background-color: #bbc5ff;
        height: 4px;
        width: 100%;
        border-radius: 100px;
      }
      .progress { display: flex; align-items: center; }
      .progress p { margin-right: 5px; font-size: 0.9em; }
      .prog-line {
        width: 5px;
        height: 18px;
        margin: 0 6px 0 10px;
        border-radius: 100px;
      }
      .progress-container { margin-bottom: 20px; display: flex; }
      button {
        padding: 10px 24px;
        min-width: 200px;
        width: auto;
        border-radius: 100px;
        height: 50px;
        cursor: pointer;
        display: flex;
        justify-self: center;
        align-items: center;
        justify-content: center;
        font-size: 1.3em;
        white-space: nowrap;
        transition: background 0.18s, box-shadow 0.18s, color 0.18s;
        margin: 16px;
        color: #FFF;
        background: #0B0A0F88;
        font-weight: 400;
        border: 2px solid #56555A;
      }
      button:hover { background-color: #262333; }
      button:active { background-color: #363346; }
      button.active {
        background-color: #fff;
        color: #000;
        box-shadow: 0 0 10px #ffffffa8;
        border: 0;
      }
      .buttons-container {
        max-width: 1000px;
        margin: auto;
        display: flex;
        justify-content: space-around;
        align-items: center;
        flex-wrap: wrap;
      }
      button.squared { min-width: 50px; width: 50px; padding: 0; font-size: 40px; }
      input[type="range"] {
        -webkit-appearance: none;
        appearance: none;
        height: 20px;
        width: 100%;
        border-radius: 999px;
        background: linear-gradient(to right, #98C7FE 0%, #DFC3FD 60%, #0002 60%, #0002 100%);
        outline: none;
      }
      input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 3px 6px #e0b1ffa1;
        border: none;
        cursor: pointer;
      }
      .controls-container { margin: 10px 0 30px 8px; padding: 10px; }
      .controls {
        display: flex;
        max-width: 500px;
        justify-content: center;
        gap: 12px;
        align-items: center;
      }
      .settings {
        padding: 15px;
        border-radius: 30px;
        background: #FFF1;
        max-width: 1000px;
        margin: auto;
      }
      @media (max-width: 524px) {
        button { width: 88%; }
        #size-settings { justify-content: center !important; }
      }
      @media (max-width: 1050px) {
        .settings { margin: 25px !important; }
      }
    `;
  }

  /**
   * Builds the interactive client-side `<script>` with a native Canvas 2D PNG exporter.
   */
  function buildSheetControllerScript(config) {
    const safeConfigJson = escapeScriptTagContent(JSON.stringify(config));
    return `
      (function () {
        'use strict';
        const CONFIG = ${safeConfigJson};
        const bg = document.querySelector('.bg');
        const mainCover = document.querySelector('#main-cover');
        const captureBtn = document.querySelector('#capture');
        let currentScale = 1;
        let currentWidth = CONFIG.initialWidth;
        let currentBgUrl = CONFIG.currentBgUrl;
        let currentDimPercent = 60;
        let compatibleMode = false;
        let isDownloading = false;
        let imgIndex = CONFIG.initialBgIndex;
        let dimRaf = 0;

        window.__nextImgFallback = function (img) {
          const list = (img.dataset.fallbacks || '').split('|').filter(Boolean);
          if (list.length === 0) {
            img.onerror = null;
            return;
          }
          const next = list.shift();
          img.dataset.fallbacks = list.join('|');
          img.src = next;
        };

        function isSafari() {
          const ua = navigator.userAgent;
          return /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua);
        }

        function isHuawei() {
          const ua = navigator.userAgent;
          return /HuaweiBrowser/.test(ua) && !/Chromium|Edg|OPR/.test(ua);
        }

        window.printPage = function () { window.print(); };

        const CARD_W = ${CARD_WIDTH};
        const CARD_H = ${CARD_HEIGHT};
        const CARD_GAP = ${CARD_GAP};
        const GRID_PAD_X = ${GRID_PAD_X};

        function computeCols(width) {
          return Math.max(1, Math.floor((width - GRID_PAD_X * 2 + CARD_GAP) / (CARD_W + CARD_GAP)));
        }

        window.setPageWidth = function (widthChange) {
          const nextWidth = currentWidth + widthChange;
          if (nextWidth <= 650) return;
          currentWidth = nextWidth;
          const cols = computeCols(nextWidth);
          const lastDocHeight = document.documentElement.scrollHeight;
          bg.style.minHeight = '0';
          bg.style.width = nextWidth + 'px';
          mainCover.style.minHeight = '0';
          document.querySelector('.main-container').style.minHeight = '0';
          document.querySelectorAll('.down').forEach(el => {
            el.style.gridTemplateColumns = 'repeat(' + cols + ', ' + CARD_W + 'px)';
          });
          const nameEl = document.querySelector('.name');
          if (nameEl) nameEl.style.maxWidth = Math.max(120, nextWidth - 550) + 'px';
          const docHeight = document.documentElement.scrollHeight;
          if (widthChange < 0) {
            window.scrollTo({ top: window.scrollY + (docHeight - lastDocHeight), behavior: 'auto' });
          }
          document.querySelector('#widthText').textContent =
            CONFIG.labels.widthLabel + ' (' + nextWidth + 'px)';
        };

        window.setPageScale = function (scaleChange) {
          const nextScale = Number((currentScale + scaleChange).toFixed(2));
          if (nextScale <= 0.05) return;
          currentScale = nextScale;
          document.querySelector('#scaleText').textContent =
            CONFIG.labels.scaleLabel + ' (' + Math.round(nextScale * 100) + '%)';
          bg.style.transformOrigin = isSafari() ? 'bottom left' : 'bottom';
          bg.style.transform = 'scale(' + nextScale + ')';
        };

        window.switchCompatibleMode = function () {
          compatibleMode = !compatibleMode;
          document.querySelector('#compatible-btn').classList.toggle('active', compatibleMode);
          document.querySelectorAll('.AP').forEach(el => el.classList.toggle('AP-compatible', compatibleMode));
          document.querySelectorAll('.R').forEach(el => el.classList.toggle('R-compatible', compatibleMode));
        };

        window.changeBackground = function () {
          if (CONFIG.backgrounds.length === 0) return;
          if (imgIndex >= CONFIG.backgrounds.length) imgIndex = 0;
          currentBgUrl = CONFIG.backgrounds[imgIndex];
          imgIndex = (imgIndex + 1) % CONFIG.backgrounds.length;
          bg.style.backgroundImage = 'url("' + currentBgUrl + '")';
        };

        function getRawUserData() {
          const node = document.getElementById('milthm-userdata');
          return node ? JSON.parse(node.textContent || '""') : '';
        }

        // ---- Fast native Canvas 2D renderer for instant PNG export ----
        const imgCache = new Map();
        function loadImgOnce(src, timeoutMs) {
          return new Promise(resolve => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            let done = false;
            const timer = setTimeout(() => {
              if (done) return;
              done = true;
              resolve(null);
            }, timeoutMs);
            img.onload = () => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              resolve(img);
            };
            img.onerror = () => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              resolve(null);
            };
            img.src = src;
          });
        }

        function loadImg(url, fallbacks) {
          const chain = [url].concat(fallbacks || []).filter(Boolean);
          const key = chain[0] || '';
          if (!key) return Promise.resolve(null);
          if (imgCache.has(key)) return imgCache.get(key);

          const promise = (async () => {
            for (let i = 0; i < chain.length; i += 1) {
              const src = chain[i];
              const isData = src.indexOf('data:') === 0;
              const maxTries = isData ? 1 : 2;
              for (let attempt = 0; attempt < maxTries; attempt += 1) {
                const reqSrc =
                  attempt === 0 ? src : src + (src.indexOf('?') >= 0 ? '&' : '?') + 'r=' + attempt;
                const loaded = await loadImgOnce(reqSrc, 8000);
                if (loaded) return loaded;
              }
            }
            return null;
          })();
          imgCache.set(key, promise);
          return promise;
        }

        async function mapConcurrent(items, limit, fn) {
          const out = new Array(items.length);
          let cursor = 0;
          const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
            while (cursor < items.length) {
              const idx = cursor++;
              out[idx] = await fn(items[idx], idx);
            }
          });
          await Promise.all(workers);
          return out;
        }

        function roundRectPath(ctx, x, y, w, h, r) {
          const radius = Math.min(r, w / 2, h / 2);
          ctx.beginPath();
          ctx.moveTo(x + radius, y);
          ctx.arcTo(x + w, y, x + w, y + h, radius);
          ctx.arcTo(x + w, y + h, x, y + h, radius);
          ctx.arcTo(x, y + h, x, y, radius);
          ctx.arcTo(x, y, x + w, y, radius);
          ctx.closePath();
        }

        function drawCover(ctx, img, x, y, w, h) {
          if (!img || !img.naturalWidth || !img.naturalHeight) return;
          const imgRatio = img.naturalWidth / img.naturalHeight;
          const boxRatio = w / h;
          let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
          if (imgRatio > boxRatio) {
            sw = img.naturalHeight * boxRatio;
            sx = (img.naturalWidth - sw) / 2;
          } else {
            sh = img.naturalWidth / boxRatio;
            sy = (img.naturalHeight - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
        }

        function truncateText(ctx, text, maxWidth) {
          const s = String(text || '');
          if (ctx.measureText(s).width <= maxWidth) return s;
          let lo = 0, hi = s.length;
          while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (ctx.measureText(s.slice(0, mid) + '…').width <= maxWidth) lo = mid;
            else hi = mid - 1;
          }
          return s.slice(0, lo) + '…';
        }

        function wrapLines(ctx, text, maxWidth) {
          if (!text) return [];
          const lines = [];
          let line = '';
          for (const ch of String(text)) {
            if (ch === '\\n') { lines.push(line); line = ''; continue; }
            const test = line + ch;
            if (ctx.measureText(test).width > maxWidth && line) {
              lines.push(line);
              line = ch;
            } else {
              line = test;
            }
          }
          if (line) lines.push(line);
          return lines;
        }

        const CAT_COLORS = {
          CB: ['#6479f1', '#9567e9'],
          CL: ['#727272', '#d3d3d3'],
          DZ: ['#93dbdb', '#b2b5c5'],
          SK: ['#6584e2', '#9cb8ec'],
          UN: ['#1a1da7', '#4d77ec'],
          SP: ['#ffffff', '#ffffff']
        };

        function catGradient(ctx, x, y, w, h, cat) {
          const pair = CAT_COLORS[cat] || CAT_COLORS.SP;
          const g = ctx.createLinearGradient(x, y + h, x + w, y);
          g.addColorStop(0, pair[0]);
          g.addColorStop(1, pair[1]);
          return g;
        }

        function drawContain(ctx, img, x, y, boxW, boxH) {
          if (!img || !img.naturalWidth || !img.naturalHeight) return;
          const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, x + (boxW - dw) / 2, y + (boxH - dh) / 2, dw, dh);
        }

        async function exportNativePng() {
          if (document.fonts && document.fonts.ready) {
            await Promise.race([
              document.fonts.ready.catch(() => {}),
              new Promise(resolve => setTimeout(resolve, 1500))
            ]);
          }

          const W = currentWidth;
          const cardW = CARD_W;
          const cardH = CARD_H;
          const gap = CARD_GAP;
          const cols = computeCols(W);
          const gridW = cols * cardW + (cols - 1) * gap;
          const gridStartX = Math.floor((W - gridW) / 2);

          const mainCards = CONFIG.mainCards || [];
          const extraCards = CONFIG.extraCards || [];
          const top20 = mainCards.slice(0, 20);
          const overflow = mainCards.slice(20);

          const fontBase = "'Chill Round', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif";
          const fontDigits = "'alimamafangyuanti', 'Chill Round', sans-serif";

          // Measure wrapped tip lines
          const measureCanvas = document.createElement('canvas');
          const mctx = measureCanvas.getContext('2d');
          mctx.font = '16px ' + fontBase;
          const tipLines = wrapLines(mctx, CONFIG.tipPlain || '', Math.max(240, W - 330));

          const headerH = 225 + Math.max(0, tipLines.length) * 24;
          const sectionTopPad = 10;
          const sectionRows = list => (list.length ? Math.ceil(list.length / cols) : 0);
          const rowsHeight = rows => (rows ? rows * cardH + (rows - 1) * gap + 20 : 0);

          let contentH = headerH + sectionTopPad + rowsHeight(sectionRows(top20));
          if (overflow.length > 0) contentH += 68 + rowsHeight(sectionRows(overflow));
          if (extraCards.length > 0) contentH += 68 + rowsHeight(sectionRows(extraCards));
          const footerH = 128;
          const H = Math.max(1778, contentH + footerH);

          // Adaptive HiDPI scale staying safely under browser dimension & pixel-area limits
          const totalCards = mainCards.length + extraCards.length;
          let dpr = totalCards < 50 ? 2 : (totalCards <= 120 ? 1.5 : 1);
          if (W * dpr > 15000) dpr = Math.min(dpr, 15000 / W);
          if (H * dpr > 15000) dpr = Math.min(dpr, 15000 / H);
          const maxPixels = 48000000;
          if (W * H * dpr * dpr > maxPixels) {
            dpr = Math.min(dpr, Math.sqrt(maxPixels / (W * H)));
          }
          dpr = Math.max(1, dpr);

          // Preload unique images with bounded concurrency (6 at a time) + per-image retry/timeout
          const allCards = mainCards.concat(extraCards);
          const uniqueCovers = new Map();
          const uniqueIcons = new Map();
          for (const c of allCards) {
            if (!uniqueCovers.has(c.coverUrl)) uniqueCovers.set(c.coverUrl, c.coverFallbacks);
            if (!uniqueIcons.has(c.iconUrl)) uniqueIcons.set(c.iconUrl, [c.iconFallbackUrl]);
          }

          const [bgImg, avatarImg, starImg, badgeBgImg] = await Promise.all([
            loadImg(currentBgUrl),
            loadImg(CONFIG.avatarUrl),
            CONFIG.starUrl ? loadImg(CONFIG.starUrl, [CONFIG.starFallbackUrl]) : Promise.resolve(null),
            CONFIG.badgeBgUrl ? loadImg(CONFIG.badgeBgUrl) : Promise.resolve(null)
          ]);

          const mediaJobs = [
            ...Array.from(uniqueCovers.entries()).map(([u, fb]) => ({ u, fb })),
            ...Array.from(uniqueIcons.entries()).map(([u, fb]) => ({ u, fb }))
          ];
          let loadedMedia = 0;
          await mapConcurrent(mediaJobs, 6, async job => {
            await loadImg(job.u, job.fb);
            loadedMedia += 1;
            if (captureBtn) {
              captureBtn.textContent = CONFIG.labels.savingImage + ' (' + loadedMedia + '/' + mediaJobs.length + ')';
            }
          });

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(W * dpr);
          canvas.height = Math.round(H * dpr);
          const ctx = canvas.getContext('2d');
          ctx.scale(dpr, dpr);

          // 1. Background + dimming overlay
          ctx.fillStyle = '#191820';
          ctx.fillRect(0, 0, W, H);
          if (bgImg) drawCover(ctx, bgImg, 0, 0, W, H);
          ctx.fillStyle = 'rgba(0,0,0,' + (currentDimPercent / 100).toFixed(3) + ')';
          ctx.fillRect(0, 0, W, H);

          // 2. Top header shade
          const topGrad = ctx.createLinearGradient(0, 0, 0, headerH);
          topGrad.addColorStop(0, 'rgba(0,0,0,0.73)');
          topGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = topGrad;
          ctx.fillRect(0, 0, W, headerH);

          // Header left: title, URL, progress
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#ffffff';
          ctx.font = '40px ' + fontBase;
          ctx.fillText('Milthm-Calculator', 40, 38);

          ctx.font = '15px ' + fontBase;
          ctx.fillStyle = '#f0f0f6';
          ctx.fillText('Generated From: ' + CONFIG.pageUrl, 44, 92);
          ctx.fillText('Chart Progress:', 44, 118);

          const progOrder = [['CL', 'CB'], ['SK', 'DZ']];
          progOrder.forEach((colCats, colIdx) => {
            colCats.forEach((cat, rowIdx) => {
              const p = CONFIG.progress[cat] || { all: 0, ap: 0, fc: 0, cl: 0 };
              const px = 44 + colIdx * 235;
              const py = 146 + rowIdx * 26;
              roundRectPath(ctx, px + 8, py + 1, 5, 18, 3);
              ctx.fillStyle = catGradient(ctx, px + 8, py + 1, 5, 18, cat);
              ctx.fill();

              ctx.font = '14px ' + fontBase;
              let tx = px + 20;
              const segs = [
                ['AP ' + p.ap, '#efbaff'],
                ['FC ' + p.fc, '#84C9FA'],
                ['CL ' + p.cl, '#c4c4c4'],
                ['/ ' + p.all, '#ffffff']
              ];
              for (const [txt, color] of segs) {
                ctx.fillStyle = color;
                ctx.fillText(txt, tx, py + 2);
                tx += ctx.measureText(txt).width + 8;
              }
            });
          });

          // Header right: avatar, star, username, reality pill, TOP20 AVG, Date
          const avX = W - 40 - 80;
          const avY = 40;
          ctx.save();
          ctx.beginPath();
          ctx.arc(avX + 40, avY + 40, 40, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          if (avatarImg) drawCover(ctx, avatarImg, avX, avY, 80, 80);
          ctx.restore();
          if (starImg) {
            const sh = starImg.naturalHeight * (80 / Math.max(1, starImg.naturalWidth));
            ctx.drawImage(starImg, avX, avY + 58, 80, sh);
          }

          const rightTextX = avX - 20;
          ctx.textAlign = 'right';
          ctx.fillStyle = '#ffffff';
          ctx.font = '22px ' + fontBase;
          ctx.fillText(truncateText(ctx, CONFIG.username, Math.max(160, W - 560)), rightTextX, 46);

          // Reality value + pill
          ctx.font = '600 21px ' + fontDigits;
          const rltText = CONFIG.averageDisplay;
          const rltTextW = ctx.measureText(rltText).width;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(rltText, rightTextX, 82);

          ctx.font = '14px ' + fontBase;
          const pillLabel = CONFIG.aprilFools ? 'YTILAER' : 'REALITY';
          const pillW = ctx.measureText(pillLabel).width + 22;
          const pillH = 26;
          const pillX = rightTextX - rltTextW - 13 - pillW;
          const pillY = 80;

          if (CONFIG.aprilFools || CONFIG.isRealityV3) {
            ctx.save();
            ctx.shadowColor = CONFIG.aprilFools ? 'rgba(255, 70, 70, 0.77)' : '#6945f7';
            ctx.shadowBlur = 14;
            roundRectPath(ctx, pillX, pillY, pillW, pillH, 13);
            ctx.fillStyle = CONFIG.aprilFools ? '#d93d3d' : '#6945f7';
            ctx.fill();
            ctx.restore();
          }

          ctx.save();
          roundRectPath(ctx, pillX, pillY, pillW, pillH, 13);
          ctx.clip();
          if (badgeBgImg) {
            drawCover(ctx, badgeBgImg, pillX, pillY, pillW, pillH);
          } else {
            ctx.fillStyle = CONFIG.aprilFools ? '#d93d3d' : (CONFIG.isRealityV3 ? '#6945f7' : '#ffffff');
            ctx.fillRect(pillX, pillY, pillW, pillH);
          }
          ctx.restore();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = (CONFIG.aprilFools || CONFIG.isRealityV3) ? '#ffffff' : '#000000';
          ctx.fillText(pillLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
          ctx.textBaseline = 'top';

          ctx.textAlign = 'right';
          ctx.fillStyle = '#f0f0f6';
          ctx.font = '15px ' + fontBase;
          ctx.fillText('TOP20 AVG ' + CONFIG.averageAvg5, W - 40, 150);
          ctx.fillText('At ' + CONFIG.dateStr, W - 40, 176);

          // Tip text
          ctx.textAlign = 'left';
          ctx.fillStyle = '#ffffff';
          ctx.font = '16px ' + fontBase;
          tipLines.forEach((line, idx) => {
            ctx.fillText(line, 40, 212 + idx * 24);
          });

          // 3. Draw card sections
          async function drawCardsBlock(cards, startY) {
            if (!cards.length) return startY;
            for (let i = 0; i < cards.length; i += 1) {
              const c = cards[i];
              const col = i % cols;
              const row = Math.floor(i / cols);
              const x = gridStartX + col * (cardW + gap);
              const y = startY + row * (cardH + gap);

              // Card background
              ctx.save();
              ctx.shadowColor = 'rgba(11, 20, 51, 0.45)';
              ctx.shadowBlur = 10;
              ctx.shadowOffsetY = 5;
              roundRectPath(ctx, x, y, cardW, cardH, 23);
              ctx.fillStyle = c.scoreIsV3 ? 'rgba(42, 41, 72, 0.90)' : 'rgba(42, 42, 58, 0.90)';
              ctx.fill();
              ctx.restore();

              roundRectPath(ctx, x, y, cardW, cardH, 23);
              ctx.strokeStyle = c.scoreIsV3 ? 'rgba(168, 158, 255, 0.16)' : 'rgba(255, 255, 255, 0.08)';
              ctx.lineWidth = 1;
              ctx.stroke();

              // Cover image (204 x 115, rounded 15px)
              const coverX = x + 10;
              const coverY = y + 10;
              const coverImg = await loadImg(c.coverUrl, c.coverFallbacks);
              ctx.save();
              roundRectPath(ctx, coverX, coverY, 204, 115, 15);
              ctx.clip();
              ctx.fillStyle = '#232234';
              ctx.fillRect(coverX, coverY, 204, 115);
              if (coverImg) drawCover(ctx, coverImg, coverX, coverY, 204, 115);
              ctx.restore();

              // Right body
              const bodyX = coverX + 204 + 8;
              const bodyRight = x + cardW - 14;

              // Rank
              ctx.textAlign = 'right';
              ctx.textBaseline = 'top';
              ctx.font = '15px ' + fontBase;
              ctx.fillStyle = c.scoreIsV3 ? '#cbbeffee' : '#dde3ffc9';
              const rankWidth = ctx.measureText(c.numStr).width + 10;
              ctx.fillText(c.numStr, bodyRight, y + 15);

              // Category bar + song title
              roundRectPath(ctx, bodyX + 8, y + 14, 6, 18, 3);
              ctx.fillStyle = catGradient(ctx, bodyX + 8, y + 14, 6, 18, c.categoryClass);
              ctx.fill();

              ctx.textAlign = 'left';
              ctx.font = '16px ' + fontBase;
              ctx.fillStyle = '#ffffff';
              const titleMaxW = Math.max(70, bodyRight - (bodyX + 20) - rankWidth);
              ctx.fillText(truncateText(ctx, c.name, titleMaxW), bodyX + 20, y + 15);

              // Grade icon + 7-digit score (preserve icon aspect ratio)
              const iconImg = await loadImg(c.iconUrl, [c.iconFallbackUrl]);
              if (iconImg) {
                drawContain(ctx, iconImg, bodyX, y + 36, 46, 46);
              }

              ctx.font = '32px ' + fontBase;
              if (c.gradeClass === 'AP') {
                if (compatibleMode) {
                  ctx.fillStyle = '#BFA0FC';
                } else {
                  const g = ctx.createLinearGradient(0, y + 74, 0, y + 42);
                  g.addColorStop(0, '#A174FA');
                  g.addColorStop(1, '#E4D7FE');
                  ctx.fillStyle = g;
                }
              } else if (c.gradeClass === 'R') {
                if (compatibleMode) {
                  ctx.fillStyle = '#969BFA';
                } else {
                  const g = ctx.createLinearGradient(0, y + 74, 0, y + 42);
                  g.addColorStop(0, '#9A6EFA');
                  g.addColorStop(1, '#92C5FA');
                  ctx.fillStyle = g;
                }
              } else {
                ctx.fillStyle = '#ffffff';
              }
              ctx.fillText(c.scoreStr, bodyX + 46, y + 43);

              // Goal text
              ctx.font = '14px ' + fontBase;
              ctx.fillStyle = '#dde3ffc9';
              ctx.fillText(c.goalPlain, bodyX + 9, y + 83);

              // Bottom meta: accuracy + rating
              ctx.font = '13.5px ' + fontBase;
              ctx.fillStyle = '#ffffffd7';
              ctx.fillText(c.acc, bodyX + 9, y + 107);

              ctx.textAlign = 'right';
              ctx.fillStyle = c.scoreIsV3 ? '#9ac9ff' : '#ffffffd7';
              ctx.fillText(c.ratingPlain, bodyRight, y + 107);
            }
            return startY + rowsHeight(sectionRows(cards));
          }

          function drawSplitTitle(label, y) {
            const leftX = Math.max(25, gridStartX);
            const rightX = Math.min(W - 25, gridStartX + gridW);
            roundRectPath(ctx, leftX, y + 16, 6, 25, 3);
            ctx.fillStyle = '#d1d8ff';
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.font = '24px ' + fontBase;
            ctx.fillStyle = '#d1d8ff';
            ctx.fillText(label, leftX + 14, y + 16);
            const lw = ctx.measureText(label).width;
            roundRectPath(ctx, leftX + 24 + lw, y + 27, Math.max(20, rightX - (leftX + 24 + lw)), 4, 2);
            ctx.fillStyle = '#bbc5ff';
            ctx.fill();
            return y + 68;
          }

          let curY = headerH + sectionTopPad;
          curY = await drawCardsBlock(top20, curY);
          if (overflow.length > 0) {
            curY = drawSplitTitle('OVERFLOW', curY);
            curY = await drawCardsBlock(overflow, curY);
          }
          if (extraCards.length > 0) {
            curY = drawSplitTitle('EXTRAS', curY);
            curY = await drawCardsBlock(extraCards, curY);
          }

          // 4. Footer
          const footY = H - footerH;
          const footGrad = ctx.createLinearGradient(0, footY, 0, H);
          footGrad.addColorStop(0, 'rgba(0,0,0,0)');
          footGrad.addColorStop(1, 'rgba(0,0,0,0.73)');
          ctx.fillStyle = footGrad;
          ctx.fillRect(0, footY, W, footerH);

          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.font = '16px ' + fontBase;
          ctx.fillStyle = '#ffffffc5';
          ctx.fillText('Generated by Milthm-Calculator | Theme MilAerno Designed by xzadudu179', W / 2, footY + 32);
          ctx.font = '13px ' + fontBase;
          ctx.fillStyle = '#ddddddaa';
          ctx.fillText(truncateText(ctx, navigator.userAgent, W - 80), W / 2, footY + 62);
          ctx.fillText(CONFIG.updatedText || '', W / 2, footY + 86);

          // 5. Fast binary PNG Blob + appended userdata (no toDataURL / atob overhead!)
          const pngBlob = await new Promise((resolve, reject) => {
            canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('canvas.toBlob returned null'))), 'image/png');
          });
          const userdataBytes = new TextEncoder().encode('userdata:' + getRawUserData());
          const combined = new Blob([pngBlob, userdataBytes], { type: 'image/png' });

          const objectUrl = URL.createObjectURL(combined);
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = 'output_MilAerno_' + CONFIG.timestamp + '.png';
          link.click();
          setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
        }

        function applyDimming(percent, slider, sliderText) {
          currentDimPercent = Number(percent);
          const alpha = Math.max(0, Math.min(1, currentDimPercent / 100));
          mainCover.style.backgroundColor = 'rgba(0, 0, 0, ' + alpha.toFixed(3) + ')';
          sliderText.textContent = currentDimPercent + '%';
          const warning = document.querySelector('#bg-warning');
          if (warning) warning.classList.toggle('hidden', currentDimPercent >= 20);
          slider.style.background =
            'linear-gradient(to right, #98C7FE 0%, #DFC3FD ' + currentDimPercent + '%, #FFF2 ' + currentDimPercent + '%, #FFF2 100%)';
        }

        window.copyJson = async function () {
          const payload = getRawUserData();
          try {
            await navigator.clipboard.writeText(payload);
            alert(CONFIG.labels.copiedAlert);
          } catch (err) {
            console.error('Copy failed:', err);
            alert(CONFIG.labels.copyFailedAlert);
          }
        };

        captureBtn.addEventListener('click', async () => {
          if (isDownloading) {
            alert(CONFIG.labels.downloadingAlert);
            return;
          }
          isDownloading = true;
          captureBtn.disabled = true;
          const prevLabel = captureBtn.textContent;
          captureBtn.textContent = CONFIG.labels.savingImage;
          try {
            await exportNativePng();
          } catch (e) {
            console.error('Failed to save image:', e);
            alert(CONFIG.labels.saveFailedPrefix + e);
          } finally {
            isDownloading = false;
            captureBtn.disabled = false;
            captureBtn.textContent = prevLabel;
          }
        });

        function initSheetUi() {
          if (isHuawei()) window.switchCompatibleMode();
          const bgSlider = document.getElementById('bg-slider');
          const bgText = document.querySelector('#bgslider-text');
          if (bgSlider && bgText) {
            applyDimming(bgSlider.value, bgSlider, bgText);
            bgSlider.addEventListener('input', e => {
              const val = e.target.value;
              if (dimRaf) cancelAnimationFrame(dimRaf);
              dimRaf = requestAnimationFrame(() => applyDimming(val, bgSlider, bgText));
            });
          }
          if (CONFIG.hasCustomBg) {
            const changeBtn = document.querySelector('#change-background');
            if (changeBtn) changeBtn.disabled = true;
          }
        }

        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', initSheetUi, { once: true });
        } else {
          initSheetUi();
        }
      })();
    `;
  }

  /**
   * Builds the complete lightweight MilAerno HTML document string (pure & testable).
   */
  function buildMilAernoDocument(params) {
    const {
      allItems,
      constantsMap,
      settings,
      userInfo,
      rawUserData,
      tipHtml,
      pageUrl,
      baseHref,
      userAgent,
      updatedText,
      lang,
      assets
    } = params;

    const aprilFools = Boolean(settings.aprilFools);
    const includeNonReality = Boolean(settings.includeNonReality);
    const apOnly = Boolean(settings.apOnly);

    const progress = realityMod.calculateChartProgress(allItems, constantsMap);
    const star = realityMod.calculateStarCount(allItems, aprilFools);
    const isRealityV3 = realityMod.isTop20V3Qualified(allItems);

    const extraItems = includeNonReality
      ? allItems.filter(item => item.constant < 1e-3)
      : [];

    const displayPool = apOnly
      ? allItems.filter(
          item =>
            Array.isArray(item.achievedStatus) &&
            (item.achievedStatus.includes(5) || item.achievedStatus.includes(2))
        )
      : allItems;

    const maxItems = Math.max(0, Number(settings.cardCount) || 0);
    const mainItems = displayPool.slice(0, maxItems);
    const totalCardCount = mainItems.length + extraItems.length;
    const width = computeSheetWidth(totalCardCount);
    const cols = computeGridColumns(width);
    const b20FloorReality = allItems?.[19]?.singleRealityRaw ?? 0;

    const resolveCoverUrls =
      assets.resolveCoverUrls ||
      (songName => {
        if (typeof assets.resolveCoverDataUrl === 'function') {
          return [assets.resolveCoverDataUrl(songName) || './jpgs/img-error.webp'];
        }
        return assetsMod.songNameToCoverUrls(songName);
      });

    const cardCtx = {
      aprilFools,
      averageReality: userInfo.average,
      b20FloorReality,
      resolveCoverUrls
    };

    const mainModels = mainItems.map((item, idx) =>
      buildCardViewModel(item, idx, { ...cardCtx, numberPrefix: '#' })
    );
    const extraModels = extraItems.map((item, idx) =>
      buildCardViewModel(item, idx, { ...cardCtx, numberPrefix: 'EX #' })
    );

    const averageRaw = aprilFools ? userInfo.average * 20 : userInfo.average;
    const averageDisplayNum =
      Math.floor((aprilFools ? userInfo.average * 20 : userInfo.averageTruncated) * 100) / 100;
    const averageDisplay = averageDisplayNum ? averageDisplayNum.toFixed(2) : '0.00';
    const averageAvg5 = averageRaw ? (Math.floor(averageRaw * 100000) / 100000).toFixed(5) : '0.00000';

    const displayNamePlain = String(userInfo.nickname || userInfo.username || 'UNKNOWN');
    const safeUsername = assetsMod.escapeHtml(displayNamePlain);
    const now = new Date();
    const dateStr = `${now.toISOString().split('T')[0]} ${now.toTimeString().split(' ')[0]}`;
    const timestamp = now.toISOString().replace(/[:\-T]/g, '_').split('.')[0];
    const labels = getSheetLabels(lang);

    const bgUrl = assets.bgUrl || assets.bgDataUrl || './jpgs/background/1.avif';
    const v3BgUrl = assets.v3BgUrl || assets.v3BgDataUrl || './jpgs/v3-bg.webp';
    const v50BgUrl = assets.v50BgUrl || assets.v50BgDataUrl || './jpgs/v50-bg.webp';
    const mainBtnBgUrl = assets.mainBtnBgUrl || assets.mainBtnBgDataUrl || './jpgs/main-btn-bg.webp';
    const avatarUrl = `./jpgs/${aprilFools ? 'avatar-aprilfools.webp' : 'avatar.webp'}`;

    const cardsHtml = buildCardsSectionHtml(mainModels, extraModels);
    const stylesCss = buildStylesCss({ width, cols, bgUrl, v3BgUrl, mainBtnBgUrl, v50BgUrl });

    const controllerScript = buildSheetControllerScript({
      initialWidth: width,
      currentBgUrl: bgUrl,
      initialBgIndex: assets.initialBgIndex,
      backgrounds: assets.backgrounds,
      hasCustomBg: Boolean(settings.customBgFile),
      timestamp,
      labels,
      pageUrl: pageUrl || '',
      dateStr,
      updatedText: updatedText || '',
      username: displayNamePlain,
      aprilFools,
      isRealityV3,
      averageDisplay,
      averageAvg5,
      avatarUrl,
      starUrl: star > 0 ? `./jpgs/icons-opt/${star}-star.webp` : '',
      starFallbackUrl: star > 0 ? `./jpgs/${star}-star.png` : '',
      badgeBgUrl: aprilFools ? v50BgUrl : isRealityV3 ? v3BgUrl : '',
      progress,
      tipPlain: stripHtmlTags(tipHtml),
      mainCards: mainModels,
      extraCards: extraModels
    });

    const safeRawUserDataJson = escapeScriptTagContent(JSON.stringify(String(rawUserData || '')));
    const safeHiddenText = assetsMod.escapeHtml(String(rawUserData || ''));
    const baseTag = baseHref ? `<base href="${assetsMod.escapeHtml(baseHref)}">` : '';

    return `<!DOCTYPE html>
<html lang="${assetsMod.escapeHtml(lang || 'zh')}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${baseTag}
  <title>${assetsMod.escapeHtml(labels.titlePrefix)}-${timestamp}</title>
  <link rel="icon" type="image/x-icon" href="./favicon.ico">
  <style>${stylesCss}</style>
</head>
<body>
  <div class="bg">
    <main id="main-cover">
      <div class="main-container">
        <aside class="top">
          <div class="cover">
            <div class="topmain">
              <div class="info">
                <h1>Milthm-Calculator</h1>
                <div class="texts">
                  <p>Generated From: ${assetsMod.escapeHtml(pageUrl)}</p>
                  <p>Chart Progress:</p>
                  ${buildProgressHtml(progress)}
                </div>
              </div>
              <div style="height:100%;text-align:right;">
                <div class="avatar-container">
                  <div class="avatar">
                    <img src="${avatarUrl}" class="avatar" alt="">
                    ${star > 0 ? `<img class="star" src="./jpgs/icons-opt/${star}-star.webp" onerror="this.onerror=null;this.src='./jpgs/${star}-star.png';" alt="">` : ''}
                  </div>
                  <div class="name-reality">
                    <p class="name">${safeUsername}</p>
                    <div class="reality">
                      <p class="reality-content ${aprilFools ? 'reality-v50' : isRealityV3 ? 'reality-v3' : ''}">${aprilFools ? 'YTILAER' : 'REALITY'}</p>
                      <p class="reality-text">${averageDisplay}</p>
                    </div>
                  </div>
                </div>
                <div style="line-height:1.7em;">
                  <p style="margin-top:30px;">TOP20 AVG ${averageAvg5}</p>
                  <p>At ${dateStr}</p>
                </div>
              </div>
            </div>
            <div class="bottom"><p>${tipHtml}</p></div>
          </div>
        </aside>
        ${cardsHtml}
      </div>
      <footer>
        <p style="margin-bottom:10px;">
          Generated by Milthm-Calculator | Theme
          <span style="color:#c3a3ff;">MilAerno</span>
          Designed by <a href="https://www.xzadudu179.top" target="_blank" rel="noopener">xzadudu179</a>
        </p>
        <p style="font-size:0.9em;color:#DDDA;margin-bottom:10px;">${assetsMod.escapeHtml(userAgent)}</p>
        <p style="font-size:0.9em;color:#DDDA;">${assetsMod.escapeHtml(updatedText)}</p>
      </footer>
    </main>
  </div>
  <div class="capture-wrap">
    <button id="capture" type="button">${assetsMod.escapeHtml(labels.saveImage)}</button>
  </div>
  <div class="settings">
    <h2 style="text-align:left;margin:15px;font-weight:normal;font-size:2rem;">${assetsMod.escapeHtml(labels.settingsHeader)}</h2>
    <div class="buttons-container">
      <button type="button" onclick="changeBackground()" id="change-background">${assetsMod.escapeHtml(labels.changeBg)}</button>
      <button type="button" id="compatible-btn" onclick="switchCompatibleMode()">${assetsMod.escapeHtml(labels.compatibleMode)}</button>
      <button type="button" onclick="printPage()">${assetsMod.escapeHtml(labels.printPage)}</button>
      <button type="button" onclick="copyJson()">${assetsMod.escapeHtml(labels.copyData)}</button>
    </div>
    <div class="buttons-container" id="size-settings" style="z-index:1000;position:relative;justify-content:space-between;max-width:1000px;margin:auto;">
      <div style="display:flex;align-items:center;">
        <button type="button" class="squared" onclick="setPageScale(-0.05)">-</button>
        <h2 style="text-align:center;font-weight:normal;" id="scaleText">${assetsMod.escapeHtml(labels.scaleLabel)} (100%)</h2>
        <button type="button" class="squared" onclick="setPageScale(0.05)">+</button>
      </div>
      <div style="display:flex;align-items:center;">
        <button type="button" class="squared" onclick="setPageWidth(-100)">-</button>
        <h2 style="text-align:center;font-weight:normal;" id="widthText">${assetsMod.escapeHtml(labels.widthLabel)} (${width}px)</h2>
        <button type="button" class="squared" onclick="setPageWidth(100)">+</button>
      </div>
    </div>
    <div class="controls-container">
      <h2 style="margin-bottom:20px;margin-left:5px;font-weight:normal;">${assetsMod.escapeHtml(labels.bgDarken)}</h2>
      <div class="controls">
        <input id="bg-slider" type="range" min="0" max="100" value="60">
        <div class="info"><div id="bgslider-text">60%</div></div>
      </div>
      <p id="bg-warning" style="color:#F77;margin-top:15px;margin-left:3px;">${assetsMod.escapeHtml(labels.bgWarning)}</p>
    </div>
    <h2 style="text-align:left;margin:15px;font-weight:normal;color:rgb(241,205,255);">${assetsMod.escapeHtml(labels.compatibleTip)}</h2>
    <h2 style="text-align:left;margin:15px;font-weight:normal;">${assetsMod.escapeHtml(labels.resizeTip)}</h2>
    <h3 style="text-align:left;margin:15px;font-weight:normal;">
      ${assetsMod.escapeHtml(labels.feedbackPrefix)}<a href="https://qm.qq.com/q/Utb6sNDvki" target="_blank" rel="noopener">${assetsMod.escapeHtml(labels.feedbackLink)}</a>${assetsMod.escapeHtml(labels.feedbackSuffix)}
    </h3>
  </div>
  <div id="hidden-json">---BEGIN_JSON---${safeHiddenText}---END_JSON---</div>
  <script type="application/json" id="milthm-userdata">${safeRawUserDataJson}</script>
  <script>${controllerScript}</script>
</body>
</html>`;
  }

  /**
   * Opens the MilAerno interactive score sheet immediately in a new browser tab.
   */
  async function openMilAernoSheet({
    allItems,
    constantsMap,
    settings,
    userInfo,
    rawUserData,
    updatedText,
    targetWindow,
    sheetToken,
    preOpened
  }) {
    const aprilFools = Boolean(settings.aprilFools);
    const bgCount = aprilFools ? BACKGROUND_COUNT_APRIL_FOOLS : BACKGROUND_COUNT;
    const bgPrefix = aprilFools ? 'yrj-' : '';
    const bgIndex = Math.floor(Math.random() * bgCount) + 1;

    const [bgUrl, tipHtml] = await Promise.all([
      settings.customBgFile
        ? assetsMod.readFileAsDataUrl(settings.customBgFile)
        : Promise.resolve(`./jpgs/background/${bgPrefix}${bgIndex}.avif`),
      assetsMod.pickTip(userInfo.averageTruncated, userInfo.nickname || userInfo.username, {
        allowHtml: true,
        mode: 'milaerno'
      })
    ]);

    const backgrounds = settings.customBgFile
      ? [bgUrl]
      : Array.from({ length: bgCount }, (_, i) => `./jpgs/background/${bgPrefix}${i + 1}.avif`);

    const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
    const baseHref = typeof document !== 'undefined' ? new URL('./', document.baseURI).href : '';

    const htmlContent = buildMilAernoDocument({
      allItems,
      constantsMap,
      settings,
      userInfo,
      rawUserData,
      tipHtml,
      pageUrl,
      baseHref,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      updatedText: updatedText || '',
      lang: typeof document !== 'undefined' ? document.documentElement.lang : 'zh',
      assets: {
        bgUrl,
        v3BgUrl: './jpgs/v3-bg.webp',
        v50BgUrl: './jpgs/v50-bg.webp',
        mainBtnBgUrl: './jpgs/main-btn-bg.webp',
        backgrounds,
        initialBgIndex: bgIndex % bgCount,
        resolveCoverUrls: songName => assetsMod.songNameToCoverUrls(songName)
      }
    });

    const token =
      sheetToken || `ml_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const storageKey = `milthmCalc.sheet.${token}`;

    // Deliver HTML to same-origin `./milaerno.html?id=<token>` via both localStorage and postMessage
    try {
      for (let i = localStorage.length - 1; i >= 0; i -= 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith('milthmCalc.sheet.')) localStorage.removeItem(k);
      }
      localStorage.setItem(storageKey, htmlContent);
    } catch {
      // Ignore storage quota/privacy errors; postMessage handles large custom backgrounds too.
    }

    const activeWindow =
      targetWindow && !targetWindow.closed
        ? targetWindow
        : preOpened
          ? null
          : window.open(`./milaerno.html?id=${encodeURIComponent(token)}`, '_blank');

    if (activeWindow || preOpened) {
      const origin = window.location.origin;
      const payload = { type: 'milthm:milaerno-html', token, html: htmlContent };
      const onReady = event => {
        if (event.origin !== origin) return;
        const msg = event.data;
        if (msg && msg.type === 'milthm:milaerno-ready' && msg.token === token) {
          try {
            (event.source || activeWindow)?.postMessage(payload, origin);
          } catch {
            // Ignore cross-window errors.
          }
          window.removeEventListener('message', onReady);
        }
      };
      window.addEventListener('message', onReady);
      setTimeout(() => window.removeEventListener('message', onReady), 15000);

      if (activeWindow) {
        try {
          activeWindow.postMessage(payload, origin);
        } catch {
          // Target tab may still be loading; localStorage + onReady handshake will deliver it.
        }
      }
      return;
    }

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  return Object.freeze({
    BACKGROUND_COUNT,
    BACKGROUND_COUNT_APRIL_FOOLS,
    CARD_WIDTH,
    CARD_HEIGHT,
    CARD_GAP,
    GRID_PAD_X,
    computeSheetWidth,
    computeGridColumns,
    escapeScriptTagContent,
    buildMilAernoDocument,
    openMilAernoSheet
  });
});
