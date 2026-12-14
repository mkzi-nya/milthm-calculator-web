/**
 * @fileoverview Shared i18n Markdown documentation viewer for `usage/`.
 *
 * Supports all 9 MilthmCalc languages (`zh`, `zh-tw`, `en`, `ja`, `ko`, `ru`,
 * `es`, `it`, `vi`), shares the `milthmCalc.lang` localStorage preference with
 * the homepage, renders Markdown + KaTeX + highlight.js locally, and mounts
 * the interactive Reality Reference Table widget.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'milthmCalc.lang';

  const LANGUAGES = Object.freeze([
    { code: 'zh', label: '简体中文' },
    { code: 'zh-tw', label: '繁體中文' },
    { code: 'en', label: 'English' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'ru', label: 'Русский' },
    { code: 'es', label: 'Español' },
    { code: 'it', label: 'Italiano' },
    { code: 'vi', label: 'Tiếng Việt' }
  ]);

  const SUPPORTED_CODES = new Set(LANGUAGES.map(item => item.code));

  const UI_STRINGS = Object.freeze({
    zh: {
      backHome: '← 返回查分器',
      navGuide: '使用说明',
      navMilkloud: 'Milkloud 令牌',
      navWiki: 'Milthm Wiki',
      langLabel: '语言',
      loading: '正在加载文档…',
      loadError: '加载文档失败，请检查网络连接或稍后重试。',
      guideTitle: 'MilthmCalc 使用说明',
      milkloudTitle: 'Milkloud 令牌帮助',
      constantLabel: '输入谱面定数 (c)：',
      constantPlaceholder: '例如 11.5',
      realityPrompt: '请输入定数 c（例如 11.5），以查看对应 Reality 与最低分数对照表。',
      realityHeader: 'Reality\t最低分数 (Score)'
    },
    'zh-tw': {
      backHome: '← 返回查分器',
      navGuide: '使用說明',
      navMilkloud: 'Milkloud 權杖',
      navWiki: 'Milthm Wiki',
      langLabel: '語言',
      loading: '正在載入文件…',
      loadError: '載入文件失敗，請檢查網路連線或稍後再試。',
      guideTitle: 'MilthmCalc 使用說明',
      milkloudTitle: 'Milkloud 權杖幫助',
      constantLabel: '輸入譜面定數 (c)：',
      constantPlaceholder: '例如 11.5',
      realityPrompt: '請輸入定數 c（例如 11.5），以查看對應 Reality 與最低分數對照表。',
      realityHeader: 'Reality\t最低分數 (Score)'
    },
    en: {
      backHome: '← Back to Calculator',
      navGuide: 'Usage Guide',
      navMilkloud: 'Milkloud Token',
      navWiki: 'Milthm Wiki',
      langLabel: 'Language',
      loading: 'Loading documentation…',
      loadError: 'Failed to load documentation. Please check your connection and try again.',
      guideTitle: 'MilthmCalc Usage Guide',
      milkloudTitle: 'Milkloud Token Guide',
      constantLabel: 'Chart Constant (c):',
      constantPlaceholder: 'e.g. 11.5',
      realityPrompt: 'Enter a chart constant c (e.g. 11.5) to calculate the Reality-to-score reference table.',
      realityHeader: 'Reality\tMin Score'
    },
    ja: {
      backHome: '← 計算機へ戻る',
      navGuide: '使い方ガイド',
      navMilkloud: 'Milkloud トークン',
      navWiki: 'Milthm Wiki',
      langLabel: '言語',
      loading: 'ドキュメントを読み込み中…',
      loadError: 'ドキュメントの読み込みに失敗しました。接続を確認して再試行してください。',
      guideTitle: 'MilthmCalc 使い方ガイド',
      milkloudTitle: 'Milkloud トークンガイド',
      constantLabel: '譜面定数 (c)：',
      constantPlaceholder: '例: 11.5',
      realityPrompt: '譜面定数 c（例: 11.5）を入力すると、Reality と必要スコアの対照表が表示されます。',
      realityHeader: 'Reality\t必要スコア (Score)'
    },
    ko: {
      backHome: '← 계산기로 돌아가기',
      navGuide: '사용 설명서',
      navMilkloud: 'Milkloud 토큰',
      navWiki: 'Milthm Wiki',
      langLabel: '언어',
      loading: '문서를 불러오는 중…',
      loadError: '문서를 불러오지 못했습니다. 네트워크를 확인한 뒤 다시 시도해 주세요.',
      guideTitle: 'MilthmCalc 사용 설명서',
      milkloudTitle: 'Milkloud 토큰 가이드',
      constantLabel: '채보 상수 (c):',
      constantPlaceholder: '예: 11.5',
      realityPrompt: '채보 상수 c(예: 11.5)를 입력하면 Reality별 최소 점수 표가 표시됩니다.',
      realityHeader: 'Reality\t최소 점수 (Score)'
    },
    ru: {
      backHome: '← К калькулятору',
      navGuide: 'Руководство',
      navMilkloud: 'Токен Milkloud',
      navWiki: 'Milthm Wiki',
      langLabel: 'Язык',
      loading: 'Загрузка документации…',
      loadError: 'Не удалось загрузить документацию. Проверьте подключение и повторите попытку.',
      guideTitle: 'Руководство MilthmCalc',
      milkloudTitle: 'Руководство по токену Milkloud',
      constantLabel: 'Константа чарта (c):',
      constantPlaceholder: 'напр. 11.5',
      realityPrompt: 'Введите константу c (например, 11.5), чтобы построить таблицу Reality и минимального счёта.',
      realityHeader: 'Reality\tМин. счёт (Score)'
    },
    es: {
      backHome: '← Volver a la calculadora',
      navGuide: 'Guía de uso',
      navMilkloud: 'Token de Milkloud',
      navWiki: 'Milthm Wiki',
      langLabel: 'Idioma',
      loading: 'Cargando documentación…',
      loadError: 'Error al cargar la documentación. Verifica tu conexión e inténtalo de nuevo.',
      guideTitle: 'Guía de uso de MilthmCalc',
      milkloudTitle: 'Guía de Token Milkloud',
      constantLabel: 'Constante del chart (c):',
      constantPlaceholder: 'ej. 11.5',
      realityPrompt: 'Introduce una constante c (ej. 11.5) para ver la tabla de Reality y puntuación mínima.',
      realityHeader: 'Reality\tPuntuación mín.'
    },
    it: {
      backHome: '← Torna al calcolatore',
      navGuide: 'Guida all’uso',
      navMilkloud: 'Token Milkloud',
      navWiki: 'Milthm Wiki',
      langLabel: 'Lingua',
      loading: 'Caricamento della documentazione…',
      loadError: 'Impossibile caricare la documentazione. Controlla la connessione e riprova.',
      guideTitle: 'Guida all’uso di MilthmCalc',
      milkloudTitle: 'Guida al Token Milkloud',
      constantLabel: 'Costante chart (c):',
      constantPlaceholder: 'es. 11.5',
      realityPrompt: 'Inserisci una costante c (es. 11.5) per visualizzare la tabella Reality / punteggio minimo.',
      realityHeader: 'Reality\tPunteggio min.'
    },
    vi: {
      backHome: '← Quay lại trình tính điểm',
      navGuide: 'Hướng dẫn sử dụng',
      navMilkloud: 'Token Milkloud',
      navWiki: 'Milthm Wiki',
      langLabel: 'Ngôn ngữ',
      loading: 'Đang tải tài liệu…',
      loadError: 'Không thể tải tài liệu. Vui lòng kiểm tra kết nối và thử lại.',
      guideTitle: 'Hướng dẫn sử dụng MilthmCalc',
      milkloudTitle: 'Hướng dẫn Token Milkloud',
      constantLabel: 'Hằng số chart (c):',
      constantPlaceholder: 'vd. 11.5',
      realityPrompt: 'Nhập hằng số c (vd. 11.5) để xem bảng tra cứu Reality và điểm tối thiểu.',
      realityHeader: 'Reality\tĐiểm tối thiểu'
    }
  });

  function normalizeLanguage(raw) {
    const value = String(raw || '').trim().toLowerCase();
    if (!value) return 'en';
    if (value.startsWith('zh')) {
      return value.includes('tw') || value.includes('hk') || value.includes('mo') || value.includes('hant')
        ? 'zh-tw'
        : 'zh';
    }
    if (SUPPORTED_CODES.has(value)) return value;
    const short = value.split('-')[0];
    return SUPPORTED_CODES.has(short) ? short : 'en';
  }

  function detectInitialLanguage(defaultLang) {
    const queryLang = new URLSearchParams(window.location.search).get('lang');
    if (queryLang) return normalizeLanguage(queryLang);
    if (defaultLang) return normalizeLanguage(defaultLang);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return normalizeLanguage(saved);
    } catch {
      // Ignore storage access errors.
    }
    return normalizeLanguage(navigator.language || navigator.userLanguage || 'zh');
  }

  function persistLanguage(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors.
    }
  }

  function resizeKatex() {
    const body = document.querySelector('.markdown-body');
    if (!body) return;
    const maxWidth = body.clientWidth;
    document.querySelectorAll('.katex-display').forEach(el => {
      el.style.fontSize = '';
      const actual = el.scrollWidth;
      if (actual > maxWidth && actual > 0) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = `${(fs * maxWidth) / actual}px`;
      }
    });
  }

  function findScoreFallback(constant, target) {
    if (globalThis.MilthmCalc?.reality?.findTargetScore) {
      return globalThis.MilthmCalc.reality.findTargetScore(constant, target);
    }
    if (target <= 0) return 600000;
    if (constant < 1e-3 || target > constant + 1.5 + 1e-9) return 'Unable to deduce points';
    if (target >= constant) {
      if (target >= constant + 1.5 - 1e-9) return 1000000;
      return Math.min(1000000, Math.ceil(850000 + (target - constant) * 100000));
    }
    if (target >= Math.max(0, 0.5 * constant - 1.5)) {
      const denominator = constant / 300000 + 1 / 100000;
      return Math.min(Math.ceil((target + (constant * 11) / 6 + 8.5) / denominator), 849999);
    }
    if (constant <= 3 + 1e-6) return 600000;
    return Math.min(Math.ceil(600000 + (target * 200000) / (constant - 3)), 699999);
  }

  function mountRealityWidget(lang) {
    const mount = document.getElementById('reality-calculator-widget');
    if (!mount) return;
    const strings = UI_STRINGS[lang] || UI_STRINGS.en;

    mount.className = 'reality-widget';
    mount.innerHTML = `
      <div class="reality-widget-controls">
        <label for="constantInput"></label>
        <input id="constantInput" type="number" step="0.1" min="0" max="20">
      </div>
      <pre><code id="realityOutput"></code></pre>
    `;

    const label = mount.querySelector('label');
    const input = mount.querySelector('#constantInput');
    const output = mount.querySelector('#realityOutput');
    label.textContent = strings.constantLabel;
    input.placeholder = strings.constantPlaceholder;

    const renderTable = () => {
      const raw = input.value.trim();
      if (!raw) {
        output.textContent = `${strings.realityHeader}\n${strings.realityPrompt}`;
        return;
      }
      const c = parseFloat(raw);
      if (!Number.isFinite(c) || c <= 0) {
        output.textContent = `${strings.realityHeader}\n${strings.realityPrompt}`;
        return;
      }

      const rows = [];
      const maxSteps = Math.round((c + 1.5) * 100);
      for (let step = maxSteps; step >= 0; step -= 1) {
        const r = step / 100;
        const score = findScoreFallback(c, r);
        rows.push(`${r.toFixed(2)}\t${score}`);
      }
      output.textContent = `${strings.realityHeader}\n${rows.join('\n')}`;
    };

    input.addEventListener('input', renderTable);
    renderTable();
  }

  function slugifyHeading(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-');
  }

  const loadedScripts = new Map();
  const loadedStyles = new Set();
  let katexRegistered = false;

  function loadScriptOnce(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loadedScripts.delete(src);
        reject(new Error(`Failed to load ${src}`));
      };
      document.head.appendChild(s);
    });
    loadedScripts.set(src, p);
    return p;
  }

  function loadStyleOnce(href) {
    if (loadedStyles.has(href)) return;
    loadedStyles.add(href);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  async function ensureKatexLoaded() {
    loadStyleOnce('../wiki/katex.min.css');
    if (typeof katex === 'undefined') {
      await loadScriptOnce('./katex.min.js');
    }
    if (typeof markedKatex === 'undefined') {
      await loadScriptOnce('./index.umd.js');
    }
    if (!katexRegistered && typeof marked !== 'undefined' && typeof markedKatex === 'function') {
      marked.use(markedKatex({ throwOnError: false }));
      katexRegistered = true;
    }
  }

  async function ensureHighlightLoaded() {
    loadStyleOnce('./github-dark.min.css');
    if (typeof hljs === 'undefined') {
      await loadScriptOnce('./highlight.min.js');
    }
  }

  function configureMarked() {
    if (typeof marked === 'undefined') return;
    if (!katexRegistered && typeof markedKatex === 'function') {
      marked.use(markedKatex({ throwOnError: false }));
      katexRegistered = true;
    }
  }

  function renderHeader(docType, lang, onLanguageChange) {
    const header = document.getElementById('doc-topbar');
    if (!header) return;
    const strings = UI_STRINGS[lang] || UI_STRINGS.en;

    header.innerHTML = `
      <div class="doc-topbar-inner">
        <nav class="doc-nav" aria-label="Documentation Navigation">
          <a href="../index.html">${strings.backHome}</a>
          <a href="./usage.html?lang=${encodeURIComponent(lang)}" class="${docType === 'guide' ? 'active' : ''}">${strings.navGuide}</a>
          <a href="./milkloud.html?lang=${encodeURIComponent(lang)}" class="${docType === 'milkloud' ? 'active' : ''}">${strings.navMilkloud}</a>
          <a href="../wiki/index.html#/">${strings.navWiki} ↗</a>
        </nav>
        <label class="doc-lang-picker">
          <span>🌐 ${strings.langLabel}</span>
          <select id="doc-lang-select" aria-label="${strings.langLabel}"></select>
        </label>
      </div>
    `;

    const select = header.querySelector('#doc-lang-select');
    for (const item of LANGUAGES) {
      const opt = document.createElement('option');
      opt.value = item.code;
      opt.textContent = item.label;
      opt.selected = item.code === lang;
      select.appendChild(opt);
    }

    select.addEventListener('change', event => {
      onLanguageChange(normalizeLanguage(event.target.value));
    });
  }

  async function loadDocument(docType, lang) {
    const content = document.getElementById('content');
    const strings = UI_STRINGS[lang] || UI_STRINGS.en;

    document.documentElement.lang = lang;
    document.title = docType === 'milkloud' ? strings.milkloudTitle : strings.guideTitle;

    if (content) {
      content.innerHTML = `<div class="doc-status">${strings.loading}</div>`;
    }

    const candidates = [lang, 'en', 'zh'].filter((code, idx, arr) => arr.indexOf(code) === idx);
    let markdown = null;

    const docsVer = document.body?.dataset?.docsVer || '';
    const verQuery = docsVer ? `?v=${encodeURIComponent(docsVer)}` : '';

    for (const code of candidates) {
      try {
        const res = await fetch(`./docs/${docType}/${code}.md${verQuery}`, { cache: 'no-cache' });
        if (res.ok) {
          markdown = await res.text();
          break;
        }
      } catch {
        // Try next fallback language.
      }
    }

    if (!markdown) {
      if (content) {
        content.innerHTML = `<div class="doc-status error">${strings.loadError}</div>`;
      }
      return;
    }

    if (content) {
      const needsMath = /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/.test(markdown);
      const needsHighlight = /```[a-zA-Z0-9_-]+/.test(markdown);

      const tasks = [];
      if (needsMath) tasks.push(ensureKatexLoaded());
      if (needsHighlight) tasks.push(ensureHighlightLoaded());
      if (tasks.length > 0) {
        await Promise.allSettled(tasks);
      }

      content.innerHTML = marked.parse(markdown, { headerIds: true, mangle: false });
      // Deterministic anchors: lowercase, strip punctuation, spaces -> '-'.
      // Translators can rely on this rule when writing `#anchor` TOC links.
      content.querySelectorAll('h1, h2, h3, h4').forEach(heading => {
        heading.id = slugifyHeading(heading.textContent);
      });
      if (needsHighlight && typeof hljs !== 'undefined') hljs.highlightAll();
      mountRealityWidget(lang);
      if (needsMath) resizeKatex();

      if (window.location.hash) {
        const targetId = decodeURIComponent(window.location.hash.slice(1));
        const target = document.getElementById(targetId);
        if (target) target.scrollIntoView();
      }
    }
  }

  function init() {
    configureMarked();
    const docType = document.body.dataset.doc || 'guide';
    const defaultLang = document.body.dataset.defaultLang || '';
    let currentLang = detectInitialLanguage(defaultLang);

    const switchLanguage = (nextLang, { updateUrl = true } = {}) => {
      currentLang = normalizeLanguage(nextLang);
      persistLanguage(currentLang);
      if (updateUrl && window.history?.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', currentLang);
        window.history.replaceState({}, '', url);
      }
      renderHeader(docType, currentLang, code => switchLanguage(code, { updateUrl: true }));
      loadDocument(docType, currentLang);
    };

    switchLanguage(currentLang, { updateUrl: false });
    window.addEventListener('resize', resizeKatex);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
