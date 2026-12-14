/**
 * @fileoverview Homepage DOM rendering for player summary, B20+ card grid,
 * responsive column layout, and score-sheet settings reader.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.renderDom = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_COLUMNS = 3;
  const CARD_OPACITY = 0.12;
  const DEFAULT_CARD_COUNT = 22;

  let currentColumns = DEFAULT_COLUMNS;

  /**
   * Reads user export settings from the homepage settings modal.
   *
   * @returns {{
   *   cardCount: number,
   *   includeNonReality: boolean,
   *   aprilFools: boolean,
   *   apOnly: boolean,
   *   customBgFile: File|null
   * }}
   */
  function readExportSettings() {
    const rawCount = parseInt(document.getElementById('cardCount')?.value, 10);
    const cardCount = Number.isFinite(rawCount) && rawCount >= 0 ? rawCount : DEFAULT_CARD_COUNT;
    const includeNonReality = document.getElementById('excludeReality')?.value === 'true';
    const aprilFools = document.getElementById('yrjds')?.value === 'true';
    const apOnly = document.getElementById('apscore')?.value === 'true';
    const bgInput = document.getElementById('bgImage');
    const customBgFile = bgInput?.files?.[0] || null;

    return {
      cardCount,
      includeNonReality,
      aprilFools,
      apOnly,
      customBgFile
    };
  }

  /**
   * Renders the player header (`Username <Reality>`) and reveals `#usercontainer`.
   *
   * @param {string} username
   * @param {number} averageTruncated
   */
  function renderUserInfo(username, averageTruncated) {
    const userInfoDiv = document.getElementById('userInfo');
    const userContainer = document.getElementById('usercontainer');
    if (userContainer) userContainer.style.display = 'block';
    if (userInfoDiv) {
      userInfoDiv.textContent = `${username || ''} ${averageTruncated}`.trim();
    }
  }

  /**
   * Computes a responsive base font size by probing the rendered grid column width.
   *
   * @param {HTMLElement} outputDiv
   * @returns {number}
   */
  function measureCardFontScale(outputDiv) {
    const probe = document.createElement('div');
    probe.classList.add('card', 'card-info');
    probe.textContent = '0000000';
    outputDiv.appendChild(probe);
    const scale = Math.max(1, Math.min(20, probe.offsetWidth * 0.07));
    outputDiv.removeChild(probe);
    return scale;
  }

  /**
   * Creates a single DOM card element for a normalized score record.
   * Uses `textContent` throughout to prevent XSS.
   *
   * @param {object} result
   * @param {number} index
   * @param {number} columns
   * @param {number} fontScale
   * @returns {HTMLDivElement}
   */
  function createCardElement(result, index, columns, fontScale) {
    const mainCard = document.createElement('div');
    const card = document.createElement('div');
    mainCard.classList.add('card');
    card.classList.add('card-inside');

    mainCard.style.background =
      result.bestLevel === 0
        ? `linear-gradient(135deg, rgba(132, 0, 195, ${CARD_OPACITY}), rgba(48, 48, 176, ${CARD_OPACITY}), rgba(46, 97, 239, ${CARD_OPACITY}))`
        : `linear-gradient(45deg, rgba(64, 40, 215, ${CARD_OPACITY}), rgba(136, 57, 254, ${CARD_OPACITY}))`;
    card.style.color = '#DDA0DD';

    if (result.bestLevel === 0) {
      card.style.border = '1.5px solid rgba(255, 255, 255, 0.3)';
    }

    const baseFontSize = Math.min(10, (window.innerWidth * window.innerHeight) / 50000);
    const metaFontSize = (baseFontSize * 4) / columns;
    const marginBottom = (baseFontSize * 4) / columns;

    const title = document.createElement('div');
    title.classList.add('title');
    title.textContent = result.name;
    Object.assign(title.style, {
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      maxWidth: '90%',
      fontSize: `${fontScale * 1.2}px`
    });
    card.appendChild(title);

    const info = document.createElement('div');
    info.classList.add('info');
    Object.assign(info.style, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      whiteSpace: 'nowrap',
      overflow: 'visible',
      maxWidth: '100%',
      fontSize: `${fontScale * 1.15}px`,
      marginBottom: `${marginBottom * 0.5}px`
    });

    const metaPrefix = document.createElement('span');
    metaPrefix.textContent = `${result.category} ${Number(result.constantv3).toFixed(1)}-> `;
    info.appendChild(metaPrefix);

    const singleRealitySpan = document.createElement('span');
    singleRealitySpan.textContent = Number(result.singleReality).toFixed(2);
    if (result.bestScore >= 1005000) {
      singleRealitySpan.style.color = '#1cd3b4';
    } else if (result.singleRealityRaw === 0) {
      singleRealitySpan.style.color = '#a5a5a5';
    }
    info.appendChild(singleRealitySpan);

    const accuracySpan = document.createElement('span');
    accuracySpan.classList.add('accuracy');
    accuracySpan.textContent = `  ${(Number(result.bestAccuracy) * 100).toFixed(2)}%`;
    Object.assign(accuracySpan.style, {
      marginLeft: 'auto',
      whiteSpace: 'nowrap',
      overflow: 'visible'
    });
    info.appendChild(accuracySpan);
    card.appendChild(info);

    const score = document.createElement('div');
    score.classList.add('score');
    score.textContent = String(result.bestScore);
    Object.assign(score.style, {
      marginBottom: `${marginBottom}px`,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      lineHeight: '1.2',
      fontSize: `${fontScale * 2.4}px`
    });

    const status = Array.isArray(result.achievedStatus) ? result.achievedStatus : [];
    if (status.includes(5)) {
      Object.assign(score.style, {
        background: 'linear-gradient(to right, #12a9fb, #ee80ff)',
        color: 'transparent',
        backgroundClip: 'text',
        WebkitBackgroundClip: 'text'
      });
    } else if (status.includes(4)) {
      Object.assign(score.style, {
        background: 'linear-gradient(to right, #5e94f3, #80b2ff)',
        color: 'transparent',
        backgroundClip: 'text',
        WebkitBackgroundClip: 'text'
      });
    } else {
      score.style.color = '#D1D1D1';
      score.style.background = '';
    }
    card.appendChild(score);

    const indexElem = document.createElement('div');
    indexElem.classList.add('index');
    indexElem.textContent = `#${index + 1}`;
    Object.assign(indexElem.style, {
      fontSize: `${metaFontSize}px`,
      marginBottom: `${marginBottom}px`,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      top: '0px'
    });
    card.appendChild(indexElem);

    mainCard.appendChild(card);
    return mainCard;
  }

  /**
   * Renders all processed score cards into `#output` using a DocumentFragment.
   *
   * @param {Array<object>} items
   * @param {number} [columns=currentColumns]
   */
  function renderCardGrid(items, columns = currentColumns) {
    const outputDiv = document.getElementById('output');
    if (!outputDiv) return;

    currentColumns = Math.max(1, columns);
    outputDiv.style.gridTemplateColumns = `repeat(${currentColumns}, 1fr)`;
    outputDiv.replaceChildren();

    if (!Array.isArray(items) || items.length === 0) return;

    const fontScale = measureCardFontScale(outputDiv);
    const fragment = document.createDocumentFragment();
    items.forEach((item, idx) => {
      fragment.appendChild(createCardElement(item, idx, currentColumns, fontScale));
    });
    outputDiv.appendChild(fragment);
  }

  /**
   * Updates the grid column count and re-renders existing cards without re-parsing JSON.
   *
   * @param {number} delta
   * @param {Array<object>} items
   * @returns {number} New column count.
   */
  function updateColumns(delta, items) {
    currentColumns = Math.max(1, currentColumns + delta);
    renderCardGrid(items, currentColumns);
    return currentColumns;
  }

  /**
   * Initializes the default grid column CSS on page load.
   */
  function initGrid() {
    const container = document.querySelector('.container');
    if (container) {
      container.style.gridTemplateColumns = `repeat(${currentColumns}, 1fr)`;
    }
  }

  /**
   * Toggles the `#picgen` loading badge visibility.
   * @param {boolean} visible
   */
  function setGeneratingIndicator(visible) {
    const el = document.getElementById('picgen');
    if (el) el.style.display = visible ? 'block' : 'none';
  }

  /**
   * Updates the generation status text (compatible with legacy `ol_updateImgGenProcess`).
   * @param {string} message
   */
  function setProgressMessage(message) {
    if (typeof globalThis.ol_runner === 'function' && typeof globalThis.ol_updateImgGenProcess === 'function') {
      globalThis.ol_runner(globalThis.ol_updateImgGenProcess, [message]);
      return;
    }
    const el = document.getElementById('img_gen_process');
    if (el) el.textContent = message;
  }

  return Object.freeze({
    DEFAULT_COLUMNS,
    getColumns: () => currentColumns,
    readExportSettings,
    renderUserInfo,
    renderCardGrid,
    updateColumns,
    initGrid,
    setGeneratingIndicator,
    setProgressMessage
  });
});
