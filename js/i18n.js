/**
 * @fileoverview Homepage internationalization (i18n) controller and settings modal helpers.
 *
 * Loads ONLY the active language file (`./lang/<code>.json`, ~6 KB) instead of the
 * full 62 KB `lang.json`, with automatic fallback to `./lang.json` if needed.
 * Persists language selection in `localStorage` (`milthmCalc.lang`).
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'milthmCalc.lang';
  const LANGUAGE_OPTIONS = Object.freeze([
    { id: 'langZh', code: 'zh' },
    { id: 'langZhTw', code: 'zh-tw' },
    { id: 'langEn', code: 'en' },
    { id: 'langJa', code: 'ja' },
    { id: 'langKo', code: 'ko' },
    { id: 'langRu', code: 'ru' },
    { id: 'langEs', code: 'es' },
    { id: 'langIt', code: 'it' },
    { id: 'langVi', code: 'vi' }
  ]);

  const SUPPORTED_LANGS = new Set(LANGUAGE_OPTIONS.map(item => item.code));
  const translations = Object.assign({}, root.__MC_INLINE_LANG__ || {});
  let fallbackCatalogPromise = null;
  let currentLang = 'zh';
  let menuVisible = false;

  function interpolateTranslation(template, variables = {}) {
    return String(template).replace(/\{(\w+)\}/g, (match, key) =>
      Object.prototype.hasOwnProperty.call(variables, key) ? String(variables[key]) : match
    );
  }

  function rawTranslation(key) {
    const table = translations[currentLang] || {};
    const fallback = translations.zh || translations.en || {};
    return table[key] ?? fallback[key];
  }

  function i18nT(key, variables = {}) {
    const value = rawTranslation(key);
    return value == null ? key : interpolateTranslation(value, variables);
  }

  function applyI18n(scopeRoot = document) {
    const scope = scopeRoot instanceof Element ? scopeRoot : document;
    const applyText = element => {
      const key = element.getAttribute('data-i18n');
      if (rawTranslation(key) != null) element.textContent = i18nT(key);
    };

    if (scope.matches?.('[data-i18n]')) applyText(scope);
    scope.querySelectorAll('[data-i18n]').forEach(applyText);

    scope.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.getAttribute('data-i18n-placeholder');
      if (rawTranslation(key) != null) element.placeholder = i18nT(key);
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(element => {
      const key = element.getAttribute('data-i18n-title');
      if (rawTranslation(key) != null) element.title = i18nT(key);
    });
    scope.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
      const key = element.getAttribute('data-i18n-aria-label');
      if (rawTranslation(key) != null) element.setAttribute('aria-label', i18nT(key));
    });
  }

  function normalizeLanguage(language) {
    const detected = String(language || '').trim().toLowerCase();
    if (!detected) return 'en';
    if (detected.startsWith('zh')) {
      return detected.includes('tw') || detected.includes('hk') || detected.includes('mo') || detected.includes('hant')
        ? 'zh-tw'
        : 'zh';
    }
    if (SUPPORTED_LANGS.has(detected)) return detected;
    const short = detected.split('-')[0];
    return SUPPORTED_LANGS.has(short) ? short : 'en';
  }

  function readSavedLanguage() {
    try {
      const queryLang = new URLSearchParams(window.location.search).get('lang');
      if (queryLang) return queryLang;
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return stored;
    } catch {
      // Ignore storage restrictions.
    }
    return navigator.language || navigator.userLanguage || 'zh';
  }

  function persistLanguage(language) {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage restrictions.
    }
  }

  function setMenuVisible(visible) {
    menuVisible = Boolean(visible);
    const menu = document.getElementById('languageMenu');
    if (menu) menu.style.display = menuVisible ? 'block' : 'none';
  }

  async function fetchJsonWithRetry(url, fetchOpts, retries = 2, timeoutMs = 8000) {
    let lastError = null;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const reqUrl = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}r=${attempt}`;
        const res = await fetch(reqUrl, Object.assign({}, fetchOpts, controller ? { signal: controller.signal } : {}));
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (err) {
        if (timer) clearTimeout(timer);
        lastError = err;
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
        }
      }
    }
    throw lastError || new Error('Failed to fetch JSON');
  }

  async function ensureLocaleLoaded(code) {
    if (translations[code]) return true;

    const manifest = root.__MC_ASSETS__ || {};
    const hashedLocaleUrl = manifest.lang && manifest.lang[code];
    const localeUrl = hashedLocaleUrl || `./lang/${encodeURIComponent(code)}.json`;
    const fetchOpts = hashedLocaleUrl ? { cache: 'default' } : { cache: 'no-cache' };

    try {
      translations[code] = await fetchJsonWithRetry(localeUrl, fetchOpts);
      return true;
    } catch {
      // Fall back to full lang.json below.
    }

    if (!fallbackCatalogPromise) {
      const allUrl = manifest.langAll || './lang.json';
      fallbackCatalogPromise = fetchJsonWithRetry(allUrl, { cache: 'no-cache' }, 1, 10000).then(all => {
        Object.assign(translations, all);
      });
    }
    try {
      await fallbackCatalogPromise;
      return Boolean(translations[code]);
    } catch (error) {
      console.error('[MilthmCalc] Failed to load translations:', error);
      return false;
    }
  }

  async function setLanguage(language, { persist = true } = {}) {
    const target = normalizeLanguage(language);
    await ensureLocaleLoaded(target);
    currentLang = translations[target] ? target : 'en';
    document.documentElement.lang = currentLang;
    if (persist) persistLanguage(currentLang);
    applyI18n(document);
    setMenuVisible(false);
    document.dispatchEvent(new CustomEvent('i18n:change', { detail: { language: currentLang } }));
  }

  function showSettings() {
    const overlay = document.getElementById('overlay');
    const modal = document.getElementById('settingsModal');
    if (overlay) overlay.style.display = 'block';
    if (modal) modal.style.display = 'block';
  }

  function closeSettings() {
    const overlay = document.getElementById('overlay');
    const modal = document.getElementById('settingsModal');
    if (overlay) overlay.style.display = 'none';
    if (modal) modal.style.display = 'none';
  }

  function applySettings() {
    closeSettings();
  }

  function init() {
    const langBtn = document.getElementById('languageButton');
    const langMenu = document.getElementById('languageMenu');

    if (langBtn) {
      langBtn.addEventListener('click', event => {
        event.stopPropagation();
        setMenuVisible(!menuVisible);
      });
    }

    for (const { id, code } of LANGUAGE_OPTIONS) {
      const item = document.getElementById(id);
      if (item) {
        item.addEventListener('click', () => setLanguage(code));
      }
    }

    document.addEventListener('click', event => {
      if (!menuVisible || !langMenu) return;
      if (!langMenu.contains(event.target) && event.target !== langBtn) {
        setMenuVisible(false);
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        setMenuVisible(false);
        closeSettings();
      }
    });

    setLanguage(readSavedLanguage(), { persist: false });
  }

  root.initUpload = root.initUpload || function () {};
  root.showSettings = showSettings;
  root.closeSettings = closeSettings;
  root.applySettings = applySettings;
  root.i18nT = i18nT;
  root.applyI18n = applyI18n;
  root.setLanguage = setLanguage;
  root.getLanguage = () => currentLang;
  root.MilthmI18n = Object.freeze({
    STORAGE_KEY,
    t: i18nT,
    apply: applyI18n,
    setLanguage,
    getLanguage: () => currentLang,
    normalizeLanguage
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
