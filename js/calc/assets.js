/**
 * @fileoverview Asset management, direct on-demand cover/icon loading,
 * data-URL caching, dynamic script loader, and tips loader for MilthmCalc.
 *
 * Replaces the legacy 11 MB `images.css` stylesheet with direct on-demand
 * fetching from `./jpgs/` and `./jpgs/icons-opt/`, cutting score-sheet image
 * bandwidth by >90% while preserving legacy CSS helpers for compatibility.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.assets = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_TIPS = Object.freeze(['这里没有提示呜呜', '喵喵喵']);
  const SONG_COVER_ALIASES = Object.freeze({
    'Fly To Meteor (Milthm Edit)': 'Fly To Meteor feat.兔柒 (Milthm Edit)',
    'LiFE Garden': 'LiFE Garden (Extended Mix)'
  });

  /** @type {Map<string, Promise<void>>} */
  const stylesheetPromises = new Map();
  /** @type {Map<string, Promise<void>>} */
  const scriptPromises = new Map();
  /** @type {Map<string, string|null>} */
  const cssDataUrlCache = new Map();
  /** @type {Map<string, Promise<HTMLImageElement>>} */
  const imageElementCache = new Map();
  /** @type {Map<string, Promise<string>>} */
  const dataUrlFetchCache = new Map();

  let tipsState = {
    plain: null,
    html: null,
    loadingPromise: null
  };

  /**
   * Escapes special HTML characters to prevent XSS in generated markup.
   * @param {*} str
   * @returns {string}
   */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Maps a song title to its legacy CSS cover class name in `images.css`.
   *
   * @param {string} name
   * @returns {string}
   */
  function songNameToCssClass(name) {
    const resolved = SONG_COVER_ALIASES[name] || name;
    const cleaned = String(resolved || '')
      .replace(/[ \-]/g, '_')
      .replace(/[()?!.#~&]/g, '')
      .toLowerCase();
    return cleaned || 'nya';
  }

  /**
   * Resolves a song title to prioritized direct `./jpgs/` cover URLs.
   * Handles known aliases, `?` -> `_` sanitization, and NFC/NFD Unicode filenames.
   *
   * @param {string} name
   * @returns {string[]}
   */
  function songNameToCoverUrls(name) {
    const resolved = SONG_COVER_ALIASES[name] || String(name || '');
    const sanitized = resolved.replace(/\?/g, '_');
    const urls = [];

    if (sanitized) {
      const nfc = sanitized.normalize('NFC');
      urls.push(`./jpgs/${encodeURIComponent(nfc)}.jpg`);
      const nfd = sanitized.normalize('NFD');
      if (nfd !== nfc) {
        urls.push(`./jpgs/${encodeURIComponent(nfd)}.jpg`);
      }
    }
    urls.push('./jpgs/img-error.webp');
    return urls;
  }

  /**
   * Resolves a grade icon base name (e.g. `'10'`) to prioritized URLs
   * (lightweight optimized WebP first, falling back to original PNG).
   *
   * @param {string} iconName
   * @returns {string[]}
   */
  function iconNameToUrls(iconName) {
    const safe = encodeURIComponent(String(iconName || '-1'));
    return [`./jpgs/icons-opt/${safe}.webp`, `./jpgs/${safe}.png`];
  }

  /**
   * Loads a single script attempt with a timeout so stalled connections fail fast.
   *
   * @param {string} url
   * @param {number} [timeoutMs=12000]
   * @returns {Promise<void>}
   */
  function loadSingleScriptAttempt(url, timeoutMs = 12000) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        script.remove();
        reject(new Error(`Timed out loading script: ${url}`));
      }, timeoutMs);

      script.addEventListener(
        'load',
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          script.dataset.loaded = '1';
          resolve();
        },
        { once: true }
      );
      script.addEventListener(
        'error',
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          script.remove();
          reject(new Error(`Failed to load script: ${url}`));
        },
        { once: true }
      );
      document.head.appendChild(script);
    });
  }

  /**
   * Dynamically loads a script at most once per `src`, with automatic same-origin
   * retry and timeout for slow/high-packet-loss networks.
   *
   * @param {string} src
   * @returns {Promise<void>}
   */
  function loadScriptOnce(src) {
    if (scriptPromises.has(src)) return scriptPromises.get(src);

    const promise = (async () => {
      if (typeof document === 'undefined') return;
      const existing = Array.from(document.scripts).find(s => s.getAttribute('src') === src);
      if (existing && existing.dataset.loaded === '1') return;

      let lastError = null;
      const maxRetries = 2;
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        const reqUrl =
          attempt === 0
            ? src
            : `${src}${src.includes('?') ? '&' : '?'}r=${attempt}_${Date.now()}`;
        try {
          await loadSingleScriptAttempt(reqUrl, 12000);
          return;
        } catch (err) {
          lastError = err;
          if (attempt < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
          }
        }
      }
      scriptPromises.delete(src);
      throw lastError || new Error(`Failed to load script: ${src}`);
    })();

    scriptPromises.set(src, promise);
    return promise;
  }

  /**
   * Idempotently loads a stylesheet (preserved for legacy compatibility).
   *
   * @param {string} [href='./images.css']
   * @returns {Promise<void>}
   */
  function loadImageStylesheet(href = './images.css') {
    if (stylesheetPromises.has(href)) {
      return stylesheetPromises.get(href);
    }

    const promise = new Promise((resolve, reject) => {
      if (typeof document === 'undefined') {
        resolve();
        return;
      }

      const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(
        link => link.getAttribute('href') === href
      );
      if (existing && existing.sheet) {
        resolve();
        return;
      }

      const link = existing || document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;

      link.addEventListener('load', () => resolve(), { once: true });
      link.addEventListener(
        'error',
        () => {
          stylesheetPromises.delete(href);
          reject(new Error(`Failed to load stylesheet: ${href}`));
        },
        { once: true }
      );

      if (!existing) {
        document.head.appendChild(link);
      }
    });

    stylesheetPromises.set(href, promise);
    return promise;
  }

  /**
   * Reads and caches the `data:image/...` URL defined on a CSS class (legacy fallback).
   *
   * @param {string} className
   * @returns {string|null}
   */
  function getDataUrlFromCssClass(className) {
    if (!className || typeof document === 'undefined') return null;
    if (cssDataUrlCache.has(className)) {
      return cssDataUrlCache.get(className);
    }

    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.left = '-99999px';
    probe.style.top = '-99999px';
    probe.style.width = '1px';
    probe.style.height = '1px';
    probe.className = className;
    document.body.appendChild(probe);
    const bg = getComputedStyle(probe).backgroundImage;
    document.body.removeChild(probe);

    if (!bg || bg === 'none') {
      cssDataUrlCache.set(className, null);
      return null;
    }

    const match = bg.match(/url\(["']?(data:image\/[^"')]+)["']?\)/i);
    const result = match ? match[1] : null;
    cssDataUrlCache.set(className, result);
    return result;
  }

  /**
   * Loads and caches an `HTMLImageElement` from a URL (or data URL).
   *
   * @param {string} src
   * @returns {Promise<HTMLImageElement>}
   */
  function loadImageElement(src) {
    if (!src) return Promise.reject(new Error('Empty image URL'));
    if (imageElementCache.has(src)) return imageElementCache.get(src);

    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });

    promise.catch(() => {
      imageElementCache.delete(src);
    });
    imageElementCache.set(src, promise);
    return promise;
  }

  /**
   * Sequentially attempts to load the first reachable `HTMLImageElement` from `urls`.
   *
   * @param {string[]} urls
   * @returns {Promise<HTMLImageElement>}
   */
  async function loadFirstImageElement(urls) {
    let lastErr = null;
    for (const url of urls) {
      if (!url) continue;
      try {
        return await loadImageElement(url);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('No candidate image loaded');
  }

  /**
   * Reads a browser `File` or `Blob` object as a Base64 data URL.
   *
   * @param {Blob} file
   * @returns {Promise<string>}
   */
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Failed to read file as data URL'));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Fetches an image URL and converts it into a Base64 data URL (cached & deduplicated).
   * If `url` is already a `data:` URL, returns it immediately.
   *
   * @param {string} url
   * @param {(message: string) => void} [onProgress]
   * @returns {Promise<string>}
   */
  async function fetchAsDataUrl(url, onProgress) {
    if (!url) return '';
    if (String(url).startsWith('data:')) return url;
    if (dataUrlFetchCache.has(url)) {
      return dataUrlFetchCache.get(url);
    }

    const promise = (async () => {
      if (typeof onProgress === 'function') {
        onProgress(`正在加载图片 "${url}"...`);
      }
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while fetching ${url}`);
      }
      const blob = await response.blob();
      return readFileAsDataUrl(blob);
    })();

    promise.catch(() => {
      dataUrlFetchCache.delete(url);
    });
    dataUrlFetchCache.set(url, promise);
    return promise;
  }

  /**
   * Sequentially tries `urls` and returns the first Base64 data URL that succeeds.
   *
   * @param {string[]} urls
   * @param {(message: string) => void} [onProgress]
   * @returns {Promise<string>}
   */
  async function fetchFirstAsDataUrl(urls, onProgress) {
    for (const url of urls) {
      if (!url) continue;
      try {
        return await fetchAsDataUrl(url, onProgress);
      } catch {
        // Try next candidate URL.
      }
    }
    return '';
  }

  /**
   * Runs an async mapper with bounded concurrency to avoid saturating mobile connections.
   *
   * @template T, R
   * @param {T[]} items
   * @param {number} concurrency
   * @param {(item: T, index: number) => Promise<R>} mapper
   * @returns {Promise<R[]>}
   */
  async function mapWithConcurrency(items, concurrency, mapper) {
    const results = new Array(items.length);
    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        results[index] = await mapper(items[index], index);
      }
    });
    await Promise.all(workers);
    return results;
  }

  /**
   * Preloads a deduplicated map of `songName -> dataURL` for only the requested songs.
   *
   * @param {string[]} songNames
   * @param {(message: string) => void} [onProgress]
   * @returns {Promise<Map<string, string>>}
   */
  async function preloadSongCoverDataUrls(songNames, onProgress) {
    const uniqueNames = [...new Set(songNames.filter(Boolean))];
    const entries = await mapWithConcurrency(uniqueNames, 8, async name => {
      const dataUrl = await fetchFirstAsDataUrl(songNameToCoverUrls(name), onProgress);
      return [name, dataUrl];
    });
    return new Map(entries);
  }

  /**
   * Loads `tips.txt` and `tips_html.txt` lazily (only when generating score sheets).
   *
   * @returns {Promise<{ plain: string[], html: string[] }>}
   */
  async function loadTips() {
    if (tipsState.plain && tipsState.html) {
      return { plain: tipsState.plain, html: tipsState.html };
    }
    if (tipsState.loadingPromise) {
      return tipsState.loadingPromise;
    }

    tipsState.loadingPromise = (async () => {
      let plain = [...DEFAULT_TIPS];
      let html = [];

      const fetchWithTimeout = (url, opts, timeoutMs = 2500) => {
        if (typeof AbortController === 'undefined') return fetch(url, opts);
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        return fetch(url, Object.assign({}, opts, { signal: ctrl.signal })).finally(() => clearTimeout(timer));
      };
      const manifest = (typeof globalThis !== 'undefined' && globalThis.__MC_ASSETS__) || {};
      const [plainRes, htmlRes] = await Promise.allSettled([
        fetchWithTimeout(manifest.tips || './tips.txt', manifest.tips ? { cache: 'default' } : { cache: 'no-cache' }),
        fetchWithTimeout(
          manifest.tipsHtml || './tips_html.txt',
          manifest.tipsHtml ? { cache: 'default' } : { cache: 'no-cache' }
        )
      ]);

      if (plainRes.status === 'fulfilled' && plainRes.value.ok) {
        const text = await plainRes.value.text();
        const lines = text.trim().split('\n').map(s => s.trim()).filter(Boolean);
        if (lines.length > 0) plain = lines;
      }

      if (htmlRes.status === 'fulfilled' && htmlRes.value.ok) {
        const text = await htmlRes.value.text();
        html = text.trim().split('\n').map(s => s.trim()).filter(Boolean);
      }

      tipsState.plain = plain;
      tipsState.html = html;
      if (typeof window !== 'undefined') {
        window.tipsCache = plain;
      }
      return { plain, html };
    })();

    return tipsState.loadingPromise;
  }

  /**
   * Selects a tip string for score sheets, substituting `{Name}` safely.
   *
   * @param {number} averageTruncated
   * @param {string} username
   * @param {{ allowHtml?: boolean, mode?: 'milaerno'|'legacy' }} [options]
   * @returns {Promise<string>}
   */
  async function pickTip(averageTruncated, username, options = {}) {
    const { allowHtml = false, mode = 'milaerno' } = options;
    const { plain, html } = await loadTips();

    const pool = allowHtml ? [...plain.map(escapeHtml), ...html] : [...plain];
    if (pool.length === 0) return '';

    let selected;
    if (mode === 'legacy') {
      if (averageTruncated >= 13.475 && Math.random() < 0.5) {
        selected = pool[0];
      } else if (averageTruncated >= 13.45 && Math.random() < 0.3) {
        selected = pool[Math.floor(Math.random() * Math.min(2, pool.length))];
      } else {
        selected = pool[Math.floor(Math.random() * pool.length)];
      }
    } else if (averageTruncated >= 13.45 && Math.random() < 0.75) {
      selected = pool[0];
    } else {
      selected = pool[Math.floor(Math.random() * pool.length)];
    }

    const safeName = allowHtml ? escapeHtml(username || 'UNKNOWN') : String(username || '玩家');
    return selected ? `Tip: ${selected.replaceAll('{Name}', safeName)}` : '';
  }

  /**
   * Clears in-memory asset caches (useful for testing).
   */
  function clearCaches() {
    cssDataUrlCache.clear();
    imageElementCache.clear();
    dataUrlFetchCache.clear();
  }

  return Object.freeze({
    escapeHtml,
    songNameToCssClass,
    songNameToCoverUrls,
    iconNameToUrls,
    loadScriptOnce,
    loadImageStylesheet,
    getDataUrlFromCssClass,
    loadImageElement,
    loadFirstImageElement,
    readFileAsDataUrl,
    fetchAsDataUrl,
    fetchFirstAsDataUrl,
    mapWithConcurrency,
    preloadSongCoverDataUrls,
    loadTips,
    pickTip,
    clearCaches
  });
});
