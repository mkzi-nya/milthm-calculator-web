/**
 * @fileoverview Homepage dialog, toast, and status helper utilities.
 *
 * Includes a tiny native `window.layer` compatibility shim so the homepage
 * works without downloading 536 KB of Layui (`layui.css` + `layui.js`).
 */
(function (root) {
  'use strict';

  const NEW_UI_JS_VER = 10;
  let nextLayerId = 1;
  const openLayers = new Map();

  function translate(key, fallback) {
    if (typeof root.i18nT === 'function') {
      const value = root.i18nT(key);
      if (value && value !== key) return value;
    }
    return fallback;
  }

  function closeLayer(id) {
    const entry = openLayers.get(id);
    if (!entry) return;
    entry.el.remove();
    openLayers.delete(id);
  }

  function closeAllLayers(type) {
    for (const [id, entry] of [...openLayers.entries()]) {
      if (!type || entry.type === type) {
        entry.el.remove();
        openLayers.delete(id);
      }
    }
  }

  // Lightweight native replacement for Layui's `layer` (`msg`, `load`, `open`, `close`, `closeAll`).
  if (!root.layer) {
    root.layer = {
      msg(text, options = {}) {
        const id = nextLayerId++;
        const toast = document.createElement('div');
        toast.className = 'mc-toast';
        if (options && options.icon != null) toast.dataset.icon = String(options.icon);
        toast.textContent = String(text ?? '');
        document.body.appendChild(toast);
        openLayers.set(id, { type: 'msg', el: toast });
        setTimeout(() => closeLayer(id), options.time || 3000);
        return id;
      },
      load() {
        const id = nextLayerId++;
        const backdrop = document.createElement('div');
        backdrop.className = 'mc-loader-backdrop';
        backdrop.innerHTML = '<div class="mc-spinner" aria-label="Loading"></div>';
        document.body.appendChild(backdrop);
        openLayers.set(id, { type: 'loading', el: backdrop });
        return id;
      },
      open(options = {}) {
        const id = nextLayerId++;
        const backdrop = document.createElement('div');
        backdrop.className = 'mc-modal-backdrop';
        const box = document.createElement('div');
        box.className = 'mc-modal-box';

        const header = document.createElement('div');
        header.className = 'mc-modal-title';
        const titleSpan = document.createElement('span');
        titleSpan.textContent = options.title || '';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'mc-modal-close';
        closeBtn.textContent = '×';
        closeBtn.setAttribute('aria-label', translate('close', '关闭'));
        closeBtn.addEventListener('click', () => closeLayer(id));
        header.append(titleSpan, closeBtn);

        const body = document.createElement('div');
        body.className = 'mc-modal-body';
        body.innerHTML = options.content || '';

        box.append(header, body);
        backdrop.appendChild(box);
        if (options.shadeClose !== false) {
          backdrop.addEventListener('click', e => {
            if (e.target === backdrop) closeLayer(id);
          });
        }
        document.body.appendChild(backdrop);
        openLayers.set(id, { type: 'dialog', el: backdrop });
        return id;
      },
      close: closeLayer,
      closeAll: closeAllLayers
    };
  }

  let authorsDialogIndex = null;

  /**
   * Opens the author & credits modal populated from `./authors.txt`.
   */
  async function show_author_info() {
    authorsDialogIndex = root.layer.open({
      type: 1,
      title: translate('siteAuthor', '作者信息').replace(/[:：]\s*$/, ''),
      content: '<div id="Authors_content" style="padding:24px"></div>',
      shadeClose: true
    });

    const loadingIndex = root.layer.load(1);
    try {
      const manifest = root.__MC_ASSETS__ || {};
      const authorsUrl = manifest.authors || 'authors.txt';
      const response = await fetch(authorsUrl, manifest.authors ? { cache: 'default' } : { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      const container = document.getElementById('Authors_content');
      if (container) {
        const formatted = text.replaceAll('{}', 'target="_blank" rel="noopener" class="superlinkR"');
        const closeText = translate('close', '关闭');
        container.innerHTML =
          `<pre>${formatted}</pre><hr>` +
          `<button type="button" class="layui-btn" id="authors-close-btn">${closeText}</button>`;
        const closeBtn = document.getElementById('authors-close-btn');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => root.layer.close(authorsDialogIndex));
        }
      }
    } catch (error) {
      console.error('[new_ui] Failed to load authors.txt:', error);
      root.layer.msg('Error / 出现错误，请检查网络连接。', { icon: 2 });
    } finally {
      root.layer.close(loadingIndex);
    }
  }

  function alert_invalid() {
    root.layer.msg('存档数据无效或无法解析。');
  }

  function genPicDialog() {
    const el = document.getElementById('picgen');
    if (el) el.style.display = 'block';
  }

  function ol_runner(func, args) {
    if (typeof func === 'function') {
      func(...(Array.isArray(args) ? args : []));
    }
  }

  function ol_updateImgGenProcess(text) {
    const el = document.getElementById('img_gen_process');
    if (el) el.textContent = String(text ?? '');
  }

  root.new_ui_js_ver = NEW_UI_JS_VER;
  root.show_author_info = show_author_info;
  root.alert_invalid = alert_invalid;
  root.genPicDialog = genPicDialog;
  root.ol_runner = ol_runner;
  root.ol_updateImgGenProcess = ol_updateImgGenProcess;
})(typeof globalThis !== 'undefined' ? globalThis : this);
