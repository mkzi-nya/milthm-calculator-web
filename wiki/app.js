/* Milthm Wiki 单页应用
 * 由 build/build.py 复制到 wiki/app.js，请勿直接修改本文件（应修改 build/app.js）。
 * 依赖：marked、markedKatex、katex、highlight.js
 * 注入：window.WIKI_NAV
 */
(function () {
  'use strict';

  var NAV = window.WIKI_NAV || { groups: [], songs: [], songSearchUrl: 'index.html#/songs' };
  var I18N = window.WIKI_I18N || { languages: [], ui: {}, routes: {}, chapters: {}, markdownTerms: {} };
  var LANG_STORAGE_KEY = 'milthmCalc.lang';
  var SUPPORTED_LANGS = (I18N.languages || []).map(function (l) { return l.code; });
  if (!SUPPORTED_LANGS.length) SUPPORTED_LANGS = ['zh', 'zh-tw', 'en', 'ja', 'ko', 'ru', 'es', 'it', 'vi'];
  var currentLang = detectInitialLanguage();
  var ROUTES = {};
  var SONGS = [];
  var currentRoute = null;
  var content = null;
  var mdBody = null;

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function scrollTop() { return window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0; }

  function normalizeLanguage(raw) {
    var val = String(raw || '').trim().toLowerCase();
    if (!val) return 'zh';
    if (val.indexOf('zh') === 0) {
      return (val.indexOf('tw') >= 0 || val.indexOf('hk') >= 0 || val.indexOf('mo') >= 0 || val.indexOf('hant') >= 0) ? 'zh-tw' : 'zh';
    }
    if (SUPPORTED_LANGS.indexOf(val) >= 0) return val;
    var short = val.split('-')[0];
    return SUPPORTED_LANGS.indexOf(short) >= 0 ? short : 'en';
  }

  function detectInitialLanguage() {
    try {
      var qLang = new URLSearchParams(location.search).get('lang');
      if (qLang) return normalizeLanguage(qLang);
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem(LANG_STORAGE_KEY);
        if (saved) return normalizeLanguage(saved);
      }
      if (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) {
        return normalizeLanguage(navigator.language || navigator.userLanguage);
      }
    } catch (e) {}
    return 'zh';
  }

  var DEFAULT_UI_ZH = {
    loading: '正在加载…',
    loadingInfo: '正在加载曲目信息…',
    loadTimeout: '加载超时，请重试',
    infoLoadFailed: '曲目信息加载失败，请重试',
    retry: '重新加载'
  };

  function t(key, vars) {
    var ui = I18N.ui || {};
    var table = ui[currentLang] || ui.en || ui.zh || DEFAULT_UI_ZH;
    var fallback = ui.zh || ui.en || DEFAULT_UI_ZH;
    var str = table[key] != null ? table[key] : (fallback[key] != null ? fallback[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace('{' + k + '}', String(vars[k]));
      });
    }
    return str;
  }

  function tRoute(route, fallback) {
    var map = (I18N.routes || {})[route];
    if (map && currentLang !== 'zh') {
      return map[currentLang] || map.en || fallback;
    }
    return fallback;
  }

  function tChapter(chapter) {
    var map = (I18N.chapters || {})[chapter];
    if (map && currentLang !== 'zh') {
      return map[currentLang] || map.en || chapter;
    }
    return chapter;
  }

  var songI18nCache = null;
  var songI18nPromise = null;

  function loadSongI18n() {
    if (songI18nCache) return Promise.resolve(songI18nCache);
    if (songI18nPromise) return songI18nPromise;
    var i18nVer = NAV.i18nVer ? ('?v=' + encodeURIComponent(NAV.i18nVer)) : '';
    songI18nPromise = fetch('i18n/song-i18n.json' + i18nVer)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { songI18nCache = data || {}; return songI18nCache; })
      .catch(function () { songI18nCache = {}; return songI18nCache; });
    return songI18nPromise;
  }

  function localizeSongBody(md, songI18n) {
    if (!md || !songI18n || currentLang === 'zh') return md;
    var out = md;
    var banner = (songI18n.wipBanner || {})[currentLang] || (songI18n.wipBanner || {}).en;
    if (banner) {
      out = out.replace(/^> 此页面正在建设中[\s\S]*?(?=\n\s*\n# )/m, banner + '\n');
    }
    if (currentLang === 'ja') {
      // Original Japanese quotes/lyrics need no redundant Chinese translation block in Japanese mode.
      out = out.replace(/\n-\s*翻译[:：]?\s*\n+```text[\s\S]*?```\s*/g, '\n');
      out = out.replace(/\n###\s*中文翻译[\s\S]*?(?=\n## |\s*$)/g, '\n');
    }
    var phrases = songI18n.phrases || {};
    var crops = songI18n.crops || {};
    var chartWord = (songI18n.chartLabel || {})[currentLang] || (songI18n.chartLabel || {}).en || 'Chart';
    var constTpl = (songI18n.constantTemplate || {})[currentLang] || (songI18n.constantTemplate || {}).en;
    var unlockTpl = (songI18n.gradeUnlockTemplate || {})[currentLang] || (songI18n.gradeUnlockTemplate || {}).en;

    out = out.split('\n').map(function (line) {
      var indent = line.match(/^(\s*)/)[1];
      var rest = line.slice(indent.length);
      var trailMatch = rest.match(/(\s+)$/);
      var trail = trailMatch ? trailMatch[1] : '';
      var trimmed = trail ? rest.slice(0, -trail.length) : rest;
      if (!trimmed) return line;
      if (phrases[trimmed]) {
        return indent + (phrases[trimmed][currentLang] || phrases[trimmed].en || trimmed) + trail;
      }
      var mChart = trimmed.match(/^(#{2,4}\s*|-\s*)(DZ|SK|CB|CL|SP|Drizzle|Sprinkle|Cloudburst|Clear|Special)\s*谱面([：:]?)$/);
      if (mChart) {
        return indent + mChart[1] + mChart[2] + ' ' + chartWord + mChart[3] + trail;
      }
      var mConst = trimmed.match(/^(-\s*)?定数为\s*([0-9.]+)\s*[。.]?$/);
      if (mConst && constTpl) {
        return indent + (mConst[1] || '') + constTpl.replace('{v}', mConst[2]) + trail;
      }
      var mGrade = trimmed.match(/^(-\s*)?在《\[([^\]]+)\]\(([^)]+)\)》的任意难度(?:中)?(?:取得|达到)\s*([A-Z]+)\s*(?:及)?以上评级(?:解锁)?[。.]?$/);
      if (mGrade && unlockTpl) {
        var linkedSong = '[' + mGrade[2] + '](' + mGrade[3] + ')';
        return indent + (mGrade[1] || '- ') + unlockTpl.replace('{song}', linkedSong).replace('{grade}', mGrade[4]) + trail;
      }
      var mCrop = trimmed.match(/^(-\s*)?(食物|观赏|菌菇|功能)\s*[×*]?\s*(\d+)$/);
      if (mCrop && crops[mCrop[2]]) {
        var cropName = crops[mCrop[2]][currentLang] || crops[mCrop[2]].en || mCrop[2];
        return indent + (mCrop[1] || '') + cropName + ' ×' + mCrop[3] + trail;
      }
      return line;
    }).join('\n');
    return out;
  }

  function localizeMarkdown(md, path, songI18n) {
    if (!md || currentLang === 'zh') return md;
    if (/^(?:\.\/)?i18n\//.test(path || '')) return md;
    var terms = (I18N.markdownTerms || {})[currentLang] || (I18N.markdownTerms || {}).en;
    var out = md;
    if (/^song\//.test(path || '')) {
      out = localizeSongBody(out, songI18n || songI18nCache);
      var chaps = I18N.chapters || {};
      Object.keys(chaps).forEach(function (ch) {
        var tr = chaps[ch][currentLang] || chaps[ch].en;
        if (tr) out = out.split('| ' + ch + ' |').join('| ' + tr + ' |');
      });
    }
    if (terms) {
      Object.keys(terms).forEach(function (k) {
        out = out.split(k).join(terms[k]);
      });
    }
    return out;
  }

  function setLanguage(lang) {
    currentLang = normalizeLanguage(lang);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (e) {}
    if (document.documentElement) document.documentElement.lang = currentLang;
    buildSidebar();
    var oldHead = $('pageHead');
    if (oldHead && oldHead.parentNode) oldHead.parentNode.replaceChild(buildPageHead(), oldHead);
    if (tocPanel && tocPanel.parentNode) {
      tocPanel.parentNode.removeChild(tocPanel);
      buildTocPanel();
    }
    renderPage(currentRoute || '/', parseHash().anchor);
  }

  /* ---------------- 路由注册 ---------------- */
  function registerRoutes() {
    ROUTES = {};
    SONGS = [];
    (NAV.groups || []).forEach(function (group) {
      (group.items || []).forEach(function (item) {
        if (!item.route) return;
        ROUTES[item.route] = { label: item.label, file: item.file, group: group.title };
      });
    });
    (NAV.songs || []).forEach(function (s) {
      ROUTES[s.route] = { label: s.label, name: s.name || s.label, file: s.file, chapter: s.chapter, song: true };
      SONGS.push(s);
    });
    Object.keys(NAV.documents || {}).forEach(function (base) {
      if (!ROUTES['/song/' + base]) ROUTES['/song/' + base] = { label: base, file: NAV.documents[base] };
    });
    (NAV.archived || []).forEach(function (s) { ROUTES[s.route] = { label: s.name, file: s.file }; });
    ROUTES['/songs'] = { label: t('songList'), songIndex: true };
    if (!ROUTES['/']) {
      ROUTES['/'] = { label: t('home'), file: NAV.homeFile || 'index.md' };
    }
  }

  function parseHash() {
    var hash = (location.hash || '#/').slice(1);
    if (hash.charAt(0) !== '/') return { route: '/', anchor: decodeSafe(hash), query: '' };
    var split = hash.indexOf('#');
    var anchor = split < 0 ? '' : decodeSafe(hash.slice(split + 1));
    var path = split < 0 ? hash : hash.slice(0, split);
    var query = path.indexOf('?');
    return { route: query < 0 ? path : path.slice(0, query), anchor: anchor,
      query: query < 0 ? '' : new URLSearchParams(path.slice(query + 1)).get('q') || '' };
  }

  function legacySongRoute(value) {
    var normalized = String(value || '').normalize('NFKC').trim().toLowerCase();
    var base = Object.keys(NAV.documents || {}).find(function (b) { return b.toLowerCase() === normalized; });
    if (base) return '/song/' + base;
    var matches = SONGS.filter(function (s) {
      return (s.aliases || [s.name]).some(function (v) { return String(v).normalize('NFKC').trim().toLowerCase() === normalized; });
    });
    var archived = (NAV.archived || []).find(function (s) { return s.name.normalize('NFKC').trim().toLowerCase() === normalized; });
    return matches.length === 1 ? matches[0].route : archived ? archived.route : '/songs?q=' + encodeURIComponent(value);
  }

  function migrateLegacyQuery() {
    if (!location.search) return;
    var params = new URLSearchParams(location.search);
    var value = params.get('song') || params.get('q');
    if (value === null && location.search.indexOf('=') < 0) value = decodeSafe(location.search.slice(1));
    if (value === null) return;
    var anchor = parseHash().anchor;
    history.replaceState(null, '', location.pathname + routeToHash(legacySongRoute(value)) + (anchor ? '#' + encodeURIComponent(anchor) : ''));
  }

  function anchorUrl(id) { return routeToHash(currentRoute) + '#' + encodeURIComponent(id); }
  function navigateAnchor(id) {
    var target = anchorUrl(decodeSafe(id));
    if (location.hash === target) scrollToAnchor(decodeSafe(id));
    else location.hash = target;
  }

  /* ---------------- 左侧栏（页面导航） ---------------- */
  var DESKTOP_MQ = (typeof window.matchMedia === 'function')
    ? window.matchMedia('(min-width: 1100px)')
    : { matches: false, addEventListener: null, addListener: null };

  function isDesktop() { return DESKTOP_MQ.matches; }

  function buildSidebar() {
    var sb = $('sidebar');
    while (sb.firstChild) sb.removeChild(sb.firstChild);

    var head = document.createElement('div');
    head.className = 'sb-head';
    var brand = document.createElement('span');
    brand.textContent = '\uD83C\uDF31 Milthm Wiki';
    head.appendChild(brand);
    var headActions = document.createElement('div');
    headActions.className = 'sb-head-actions';
    var sbLang = document.createElement('select');
    sbLang.id = 'wikiSidebarLang';
    sbLang.className = 'top-btn wiki-lang-select sb-lang-select';
    sbLang.setAttribute('aria-label', t('langLabel'));
    (I18N.languages || []).forEach(function (item) {
      var opt = document.createElement('option');
      opt.value = item.code;
      opt.textContent = item.label;
      opt.selected = item.code === currentLang;
      sbLang.appendChild(opt);
    });
    sbLang.addEventListener('change', function () { setLanguage(sbLang.value); });
    headActions.appendChild(sbLang);
    var closeBtn = document.createElement('button');
    closeBtn.className = 'sb-close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t('closeMenu'));
    closeBtn.textContent = '\u00d7';
    closeBtn.addEventListener('click', closeSidebar);
    headActions.appendChild(closeBtn);
    head.appendChild(headActions);
    sb.appendChild(head);

    // 回到主页 / 回到歌曲目录（曲目页显示）
    var navTop = document.createElement('div');
    navTop.className = 'sb-toplinks';

    var homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'sb-home';
    homeBtn.textContent = t('backHome');
    homeBtn.addEventListener('click', function () { closeSidebar(); nav('/'); });
    navTop.appendChild(homeBtn);

    var songsBtn = document.createElement('button');
    songsBtn.type = 'button';
    songsBtn.className = 'sb-home sb-home-sub';
    songsBtn.id = 'sbBackSongs';
    songsBtn.textContent = t('backSongs');
    songsBtn.style.display = 'none';
    songsBtn.addEventListener('click', function () { closeSidebar(); nav('/songs'); });
    navTop.appendChild(songsBtn);

    sb.appendChild(navTop);

    // 单一「页面」分组：固定展开，不折叠
    var pageGroup = document.createElement('div');
    pageGroup.className = 'sb-group sb-pages';
    var pageHead = document.createElement('div');
    pageHead.className = 'sb-ghead sb-ghead-static';
    pageHead.textContent = t('pages');
    pageGroup.appendChild(pageHead);
    var pageBody = document.createElement('div');
    pageBody.className = 'sb-gbody';
    pageBody.id = 'pageNav';
    (NAV.groups || []).forEach(function (group) {
      (group.items || []).forEach(function (item) {
        pageBody.appendChild(buildListItem(tRoute(item.route, item.label), item.route, 'nav', ''));
      });
      (group.external || []).forEach(function (item) {
        pageBody.appendChild(externalItem({ label: tRoute(item.href, item.label), href: item.href, target: item.target }));
      });
    });
    pageGroup.appendChild(pageBody);
    sb.appendChild(pageGroup);

    // 「其他页面」：未进入目录的相关网站，固定显示在底部
    if ((NAV.otherPages || []).length) {
      var otherGroup = document.createElement('div');
      otherGroup.className = 'sb-group sb-others';
      var otherHead = document.createElement('div');
      otherHead.className = 'sb-ghead sb-ghead-static';
      otherHead.textContent = t('otherPages');
      otherGroup.appendChild(otherHead);
      var otherBody = document.createElement('div');
      otherBody.className = 'sb-gbody sb-others-body';
      otherBody.id = 'otherNav';
      NAV.otherPages.forEach(function (item) {
        otherBody.appendChild(externalItem(item));
      });
      otherGroup.appendChild(otherBody);
      sb.appendChild(otherGroup);
    }

    var foot = document.createElement('div');
    foot.className = 'sb-foot';
    foot.textContent = 'Milthm Wiki' + (NAV.version ? ' · v' + NAV.version : '');
    sb.appendChild(foot);
  }

  function buildListItem(label, route, type, extraClass) {
    var a = document.createElement('a');
    a.className = 'sb-item nav-' + type + (extraClass ? ' ' + extraClass : '');
    a.dataset.route = route || '';
    a.textContent = label;
    a.href = routeToHash(route);
    a.addEventListener('click', function (e) {
      e.preventDefault();
      closeSidebar();
      closeTocPanel();
      nav(route);
    });
    return a;
  }

  function externalItem(item) {
    var a = document.createElement('a');
    a.className = 'sb-item sb-ext';
    a.textContent = item.label;
    a.href = item.href;
    a.target = (item.target || '_self');
    return a;
  }

  function updateSidebarActive(route) {
    var items = document.querySelectorAll('.sb-item[data-route]');
    items.forEach(function (a) {
      a.classList.toggle('cur', a.dataset.route === route);
    });
  }

  function updateSidebarForRoute(route) {
    var back = $('sbBackSongs');
    if (back) back.style.display = /^\/song\//.test(route) ? '' : 'none';
  }

  function applySidebarDefaults() {
    document.body.classList.toggle('sb-fixed', isDesktop());
    document.body.classList.toggle('toc-fixed', isDesktop());
  }

  function openSidebar() { closeTocPanel(); $('sidebar').classList.add('on'); $('scrim').classList.add('on'); }
  function closeSidebar() { $('sidebar').classList.remove('on'); $('scrim').classList.remove('on'); }

  /* ---------------- 右侧栏（总览） ---------------- */
  var tocPanel = null;
  var tocSearch = null;
  var tocList = null;
  var tocScope = 'headings'; // 'headings' | 'songs'
  var tocCollapseState = { '__all__': true };
  var tocScrollFrame = 0;

  function buildTocPanel() {
    tocPanel = document.createElement('aside');
    tocPanel.id = 'tocPanel';

    var head = document.createElement('div');
    head.className = 'toc-head';
    var title = document.createElement('span');
    title.className = 'toc-title';
    title.textContent = t('tocTitle');
    head.appendChild(title);
    var closeToc = document.createElement('button');
    closeToc.className = 'sb-close toc-close';
    closeToc.type = 'button';
    closeToc.setAttribute('aria-label', t('closeToc'));
    closeToc.textContent = '\u00d7';
    closeToc.addEventListener('click', closeTocPanel);
    head.appendChild(closeToc);
    tocPanel.appendChild(head);

    tocSearch = document.createElement('input');
    tocSearch.className = 'toc-search';
    tocSearch.type = 'search';
    tocSearch.placeholder = t('searchPlaceholder');
    tocSearch.addEventListener('input', function () { filterToc(tocSearch.value); });
    tocPanel.appendChild(tocSearch);

    tocList = document.createElement('div');
    tocList.id = 'tocList';
    tocList.className = 'toc-list';
    tocPanel.appendChild(tocList);

    document.body.appendChild(tocPanel);
  }

  function openTocPanel() {
    closeSidebar();
    if (tocPanel) tocPanel.classList.add('on');
    if (!isDesktop()) $('scrim').classList.add('on');
  }
  function closeTocPanel() {
    if (tocPanel) tocPanel.classList.remove('on');
    $('scrim').classList.remove('on');
  }

  function setTocScope(scope) {
    tocScope = scope;
    var showSearch = true;
    if (tocSearch) {
      tocSearch.style.display = showSearch ? '' : 'none';
      tocSearch.placeholder = scope === 'songs' ? t('searchSongsPlaceholder') : t('searchHeadingsPlaceholder');
      tocSearch.value = '';
    }
  }

  function rebuildToc() {
    if (!tocList) return;
    tocList.innerHTML = '';
    if (tocScope === 'songs') {
      var chapters = [];
      var grouped = {};
      SONGS.forEach(function (song) {
        var chapter = song.chapter || '未分组';
        if (!grouped[chapter]) { grouped[chapter] = []; chapters.push(chapter); }
        grouped[chapter].push(song);
      });
      appendSongTocGroup(t('allSongs'), '__all__', SONGS.slice().sort(compareSongNames), true);
      chapters.forEach(function (chapter) {
        appendSongTocGroup(tChapter(chapter), chapter, grouped[chapter], false);
      });
      focusCurrentSongInToc(currentRoute);
      return;
    }
    if (!mdBody) return;
    var hs = mdBody.querySelectorAll(currentRoute === '/charter' ? 'h2' : 'h2,h3');
    var maxToc = Infinity;
    var count = 0;
    hs.forEach(function (h) {
      if (count >= maxToc) return;
      if (!h.id) return;
      var d = document.createElement('a');
      d.className = 'sb-item toc' + (h.tagName === 'H3' ? ' lv3' : '');
      d.textContent = h.textContent;
      d.dataset.headingId = h.id;
      d.href = anchorUrl(h.id);
      d.addEventListener('click', function (e) {
        e.preventDefault();
        closeTocPanel();
        navigateAnchor(h.id);
      });
      tocList.appendChild(d);
      count++;
    });
    if (!count) {
      var none = document.createElement('div');
      none.className = 'toc-empty';
      none.textContent = t('noHeadings');
      tocList.appendChild(none);
    }
    updateTocHeadingFromScroll();
  }

  function compareSongNames(a, b) {
    // build 阶段已算好全局排序键/序号，运行时直接比较，避免重复计算。
    if (typeof a.sortIndex === 'number' && typeof b.sortIndex === 'number') return a.sortIndex - b.sortIndex;
    return String(a.name || a.label).localeCompare(String(b.name || b.label), 'zh-Hans-CN', {
      numeric: true, sensitivity: 'base'
    });
  }

  function appendSongTocGroup(label, key, songs, defaultCollapsed) {
    var group = document.createElement('section');
    group.className = 'toc-group' + (key === '__all__' ? ' toc-all' : '');
    group.dataset.groupKey = key;
    var collapsed = Object.prototype.hasOwnProperty.call(tocCollapseState, key)
      ? tocCollapseState[key] : defaultCollapsed;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'sb-chapter toc-group-toggle';
    toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    var text = document.createElement('span');
    text.textContent = label;
    var icon = document.createElement('span');
    icon.className = 'toc-group-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = collapsed ? '⌄' : '^';
    toggle.appendChild(text);
    toggle.appendChild(icon);
    var body = document.createElement('div');
    body.className = 'toc-group-items';
    body.hidden = collapsed;
    songs.forEach(function (song) {
      body.appendChild(buildListItem(song.name || song.label, song.route, 'song', 'sb-song'));
    });
    toggle.addEventListener('click', function () {
      var nextCollapsed = toggle.getAttribute('aria-expanded') === 'true';
      tocCollapseState[key] = nextCollapsed;
      toggle.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
      icon.textContent = nextCollapsed ? '⌄' : '^';
      body.hidden = nextCollapsed;
    });
    group.appendChild(toggle);
    group.appendChild(body);
    tocList.appendChild(group);
  }

  function scrollTocItemToTop(item) {
    if (!tocList || !item) return;
    var desired = tocList.scrollTop + item.getBoundingClientRect().top - tocList.getBoundingClientRect().top;
    var group = item.closest('.toc-group');
    var sticky = group && group.querySelector('.toc-group-toggle');
    if (sticky) desired -= sticky.offsetHeight;
    var max = Math.max(0, tocList.scrollHeight - tocList.clientHeight);
    tocList.scrollTo({ top: Math.max(0, Math.min(desired, max)), behavior: 'auto' });
  }

  function setCurrentTocItem(item) {
    if (!tocList || !item || item.classList.contains('cur')) return;
    tocList.querySelectorAll('.sb-item.cur').forEach(function (node) { node.classList.remove('cur'); });
    item.classList.add('cur');
    scrollTocItemToTop(item);
  }

  function focusCurrentSongInToc(route) {
    if (!tocList || !/^\/song\//.test(route || '')) return;
    var candidates = Array.from(tocList.querySelectorAll('.sb-item[data-route]')).filter(function (item) {
      return item.dataset.route === route && !item.closest('.toc-all');
    });
    var item = candidates[0] || Array.from(tocList.querySelectorAll('.sb-item[data-route]')).find(function (node) {
      return node.dataset.route === route;
    });
    if (!item) return;
    var group = item.closest('.toc-group');
    if (group) {
      var toggle = group.querySelector('.toc-group-toggle');
      var body = group.querySelector('.toc-group-items');
      tocCollapseState[group.dataset.groupKey] = false;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.querySelector('.toc-group-icon').textContent = '^';
      body.hidden = false;
    }
    requestAnimationFrame(function () { setCurrentTocItem(item); });
  }

  function updateTocHeadingFromScroll() {
    if (tocScope !== 'headings' || !tocList || !mdBody) return;
    var links = Array.from(tocList.querySelectorAll('.sb-item[data-heading-id]'));
    if (!links.length) return;
    var threshold = getTopbarOffset() + 14;
    var current = links[0];
    links.forEach(function (link) {
      var heading = document.getElementById(link.dataset.headingId);
      if (heading && heading.getBoundingClientRect().top <= threshold) current = link;
    });
    setCurrentTocItem(current);
  }

  function scheduleTocScrollUpdate() {
    if (tocScrollFrame) return;
    tocScrollFrame = requestAnimationFrame(function () {
      tocScrollFrame = 0;
      updateTocHeadingFromScroll();
    });
  }

  function filterToc(q) {
    if (!tocList) return;
    q = String(q || '').replace(/^\s+|\s+$/g, '').toLowerCase();
    if (tocScope === 'songs') {
      tocList.querySelectorAll('.toc-group').forEach(function (group) {
        var hits = 0;
        group.querySelectorAll('.sb-item').forEach(function (item) {
          var hit = !q || item.textContent.toLowerCase().indexOf(q) >= 0
            || (item.dataset.route || '').toLowerCase().indexOf(q) >= 0;
          item.style.display = hit ? '' : 'none';
          if (hit) hits++;
        });
        group.hidden = !!q && !hits;
        var body = group.querySelector('.toc-group-items');
        body.hidden = q ? false : !!tocCollapseState[group.dataset.groupKey];
      });
      return;
    }
    var items = tocList.querySelectorAll('.sb-item');
    items.forEach(function (a) {
      var hit = !q || a.textContent.toLowerCase().indexOf(q) >= 0
        || (a.dataset.route || '').toLowerCase().indexOf(q) >= 0;
      a.style.display = hit ? '' : 'none';
    });
  }

  function updateTocForRoute(route) {
    var onSong = /^\/song\//.test(route) || route === '/songs';
    setTocScope(onSong ? 'songs' : 'headings');
    rebuildToc();
  }

  /* ---------------- 内容渲染 ---------------- */
  var currentDocTitle = '';

  function buildTocFromDom() {
    rebuildToc();
  }

  function scrollToAnchor(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var offset = getTopbarOffset() + 12;
    var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo(0, Math.max(0, y));
  }

  function getTopbarOffset() {
    var head = $('pageHead');
    return head && getComputedStyle(head).display !== 'none' ? head.getBoundingClientRect().height : 0;
  }

  var pageRequest = 0;
  var renderedRoute = null;
  function renderPage(route, anchor) {
    closeInfo();
    var request = ++pageRequest;
    var entry = ROUTES[route] || ROUTES['/'];
    if (/^garden/.test(route)) {
      window.location.href = 'garden.html';
      return;
    }
    if (route === '/song-search') { route = '/songs'; entry = ROUTES['/songs']; }
    currentRoute = route;
    renderedRoute = null;
    mdBody.classList.toggle('people-page', ['/artist', '/charter', '/illustrator'].indexOf(route) >= 0);
    updateSidebarActive(route);
    updateSidebarForRoute(route);
    updateTocForRoute(route);
    if (entry.songIndex) {
      setPageTitle(tRoute('/songs', entry.label));
      renderSongIndex();
      renderedRoute = route;
      if (anchor) scrollToAnchor(anchor); else window.scrollTo(0, 0);
      return;
    }
    setPageTitle(t('loading'));
    var i18nVer = NAV.i18nVer ? ('?v=' + encodeURIComponent(NAV.i18nVer)) : '';
    var mdCandidates = (route === '/' && currentLang !== 'zh')
      ? ['i18n/' + currentLang + '/index.md' + i18nVer, 'i18n/en/index.md' + i18nVer, entry.file]
      : [entry.file];
    var songI18nTask = (currentLang !== 'zh' && /^song\//.test(entry.file || ''))
      ? loadSongI18n()
      : Promise.resolve(null);
    var fetchWithFallback = function (idx) {
      var targetFile = mdCandidates[idx];
      return Promise.all([fetchMd(targetFile), songI18nTask]).then(function (pair) {
        return { md: localizeMarkdown(pair[0], targetFile, pair[1]), file: targetFile };
      }).catch(function (err) {
        if (idx + 1 < mdCandidates.length) return fetchWithFallback(idx + 1);
        throw err;
      });
    };
    fetchWithFallback(0)
      .then(function (res) {
        if (request !== pageRequest) return;
        renderMarkdown(res.md, Object.assign({}, entry, { label: tRoute(route, entry.label), file: res.file }));
        renderedRoute = route;
      })
      .then(function () {
        if (request !== pageRequest) return;
        if (anchor) scrollToAnchor(anchor); else window.scrollTo(0, 0);
      })
      .catch(function (err) {
        if (request !== pageRequest) return;
        showRenderError(entry, err);
      });
  }

  /* ---- 曲目列表页（SPA 版） ---- */
  function renderSongIndex() {
    if (!mdBody) return;
    revokeTrackedMediaObjectUrls();
    var wrap = document.createElement('div');
    wrap.className = 'song-index';

    var search = document.createElement('input');
    search.className = 'song-search-input';
    search.type = 'search';
    search.placeholder = t('songSearchInputPlaceholder');
    wrap.appendChild(search);

    var count = document.createElement('div');
    count.className = 'song-index-count';
    wrap.appendChild(count);

    var list = document.createElement('div');
    list.className = 'song-index-list';
    wrap.appendChild(list);

    var chapters = [];
    var seen = {};
    SONGS.forEach(function (s) {
      var c = s.chapter || '未分组';
      if (!seen[c]) { seen[c] = []; chapters.push(c); }
      seen[c].push(s);
    });

    var chapterEls = [];
    chapters.forEach(function (c) {
      var sec = document.createElement('section');
      sec.className = 'song-chapter';
      var h = document.createElement('h2');
      h.id = 'chap-' + chapterEls.length;
      var hlink = document.createElement('a');
      hlink.className = 'song-chapter-link';
      hlink.textContent = tChapter(c);
      hlink.href = anchorUrl(h.id);
      hlink.addEventListener('click', function (e) { e.preventDefault(); navigateAnchor(h.id); });
      h.appendChild(hlink);
      sec.appendChild(h);
      var grid = document.createElement('div');
      grid.className = 'song-grid';
      seen[c].forEach(function (s) {
        var a = document.createElement('a');
        a.className = 'song-card';
        a.href = routeToHash(s.route);
        var t = document.createElement('span');
        t.className = 'song-card-title';
        t.textContent = s.name || s.label;
        a.appendChild(t);
        a.addEventListener('click', function (e) { e.preventDefault(); closeSidebar(); nav(s.route); });
        grid.appendChild(a);
      });
      sec.appendChild(grid);
      list.appendChild(sec);
      chapterEls.push({ name: c, el: sec, items: seen[c] });
    });

    function apply(q) {
      q = String(q || '').replace(/^\s+|\s+$/g, '').toLowerCase();
      var total = 0;
      chapterEls.forEach(function (ch) {
        var hitItems = !q ? ch.items : ch.items.filter(function (s) {
          return (s.name || s.label).toLowerCase().indexOf(q) >= 0 || (s.chapter || '').toLowerCase().indexOf(q) >= 0 || (s.artist || '').toLowerCase().indexOf(q) >= 0 || (s.aliases || []).join(' ').toLowerCase().indexOf(q) >= 0;
        });
        if (hitItems.length) {
          ch.el.style.display = '';
          ch.el.querySelectorAll('.song-card').forEach(function (card, i) {
            card.style.display = hitItems.indexOf(ch.items[i]) >= 0 ? '' : 'none';
          });
          total += hitItems.length;
        } else {
          ch.el.style.display = 'none';
        }
      });
      count.textContent = q ? t('foundSongsCount', { n: total }) : t('totalSongsCount', { n: SONGS.length });
    }

    search.addEventListener('input', function () { apply(search.value); });
    search.value = parseHash().query;
    apply(search.value);

    mdBody.innerHTML = '';
    mdBody.appendChild(wrap);
    currentDocTitle = t('songList');
    buildTocFromDom();
    window.dispatchEvent(new Event('wiki:render'));
  }

  function showRenderError(entry, err) {
    if (!mdBody) return;
    var msg = esc(String(err && err.message ? err.message : err));
    mdBody.innerHTML =
      '<section class="chap"><div class="chap-bar"><span class="chap-title">' + esc(t('loadFailed')) + '</span></div>' +
      '<div class="chap-body"><p>' + esc(t('cannotLoadFile')) + ' <code>' + esc(entry.file) + '</code></p>' +
      '<pre>' + msg + '</pre></div></section>';
  }

  function setPageTitle(label) {
    var el = $('pageTitle');
    if (el) el.textContent = label || 'Milthm Wiki';
    document.title = (label ? label + ' · ' : '') + 'Milthm Wiki';
  }

  function fetchMd(path) {
    return fetch(path, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + '：' + path);
      return res.text();
    }).then(function (text) {
      if (!text || !text.replace(/\s/g, '')) throw new Error('文件为空：' + path);
      return text;
    });
  }

  /* ---------------- Markdown 渲染管线 ---------------- */
  function encodeInfoTarget(payload) {
    return encodeURIComponent(payload).replace(/\(/g, '%28').replace(/\)/g, '%29');
  }

  function transformLinks(md) {
    var result = String(md).replace(/\]\(info:(info\(.*?\))\)/g, function (m, payload) {
      return '](info:' + encodeInfoTarget(payload) + ')';
    });
    return result.replace(/^(!\[[^\]]*\]\()(\.\.\/\.\.\/jpgs\/.+)(\))\s*$/gm, function (m, open, target, close) {
      if (target.charAt(0) === '<' && target.charAt(target.length - 1) === '>') return m;
      return open + '<' + target + '>' + close;
    });
  }

  function enhanceCodeBlocks(root) {
    root.querySelectorAll('pre').forEach(function (pre) {
      if (pre.parentNode && pre.parentNode.classList && pre.parentNode.classList.contains('code-wrap')) return;
      var wrap = document.createElement('div');
      wrap.className = 'code-wrap';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy';
      btn.textContent = t('copy');
      btn.addEventListener('click', function () {
        var codeEl = pre.querySelector('code');
        var text = codeEl ? codeEl.innerText : pre.innerText;
        var done = function () {
          btn.textContent = t('copied');
          btn.classList.add('copied');
          setTimeout(function () { btn.textContent = t('copy'); btn.classList.remove('copied'); }, 1500);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
        } else {
          fallbackCopy(text, done);
        }
      });
      wrap.insertBefore(btn, pre);
    });
  }

  function markExceptionalLinks(root) {
    root.querySelectorAll('a').forEach(function (link) {
      var text = link.textContent || '';
      var needsUnderline = /\s/.test(text.trim())
        || /[\u200B-\u200D\u2060\uFEFF]/.test(text)
        || /\p{Extended_Pictographic}/u.test(text);
      link.classList.toggle('link-needs-underline', needsUnderline);
    });
  }

  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch (e) {}
  }

  function postRender(contentRoot, entry) {
    var ids = new Set();
    contentRoot.querySelectorAll('h1,h2,h3,h4').forEach(function (h) {
      var base = h.id || h.textContent.toLowerCase().replace(/\s+/g, '-');
      var id = base, number = 2;
      while (ids.has(id)) id = base + '-' + number++;
      ids.add(id); h.id = id;
    });
    bindHeadingAnchors(contentRoot);
    if (window.hljs) {
      try {
        contentRoot.querySelectorAll('pre code').forEach(function (b) {
          if (b.dataset.highlighted === 'yes') return;
          hljs.highlightElement(b);
          b.dataset.highlighted = 'yes';
        });
      } catch (e) {}
    }
    if (entry && /^song\//.test(entry.file || '')) {
      contentRoot.querySelectorAll('img[src^="../../"]').forEach(function (img) {
        img.src = new URL(img.getAttribute('src'), new URL(entry.file, location.href)).href;
      });
    }
    enhanceCodeBlocks(contentRoot);
    resizeKatex();
    bindLinks(contentRoot);
    markExceptionalLinks(contentRoot);
    bindInfoLinks(contentRoot);
    hydrateWikiMedia(contentRoot);
    wireRealityTool();
    mountLeaderboard(contentRoot, entry);
    buildTocFromDom();
    window.dispatchEvent(new Event('wiki:render'));
  }

  var lbCache = Object.create(null);
  var lbPending = Object.create(null);

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function fmtDateShort(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  function fmtDateTime(iso) {
    if (!iso) return '';
    return String(iso).replace('T', ' ').replace(/Z$/, '').slice(0, 16);
  }

  function loadLeaderboard(base) {
    if (lbCache[base]) return Promise.resolve(lbCache[base]);
    if (lbPending[base]) return lbPending[base];
    var lbVer = (NAV && (NAV.leaderboardVer || NAV.i18nVer)) || '';
    var ver = lbVer ? '?v=' + encodeURIComponent(lbVer) : '';
    var url = 'leaderboard/' + encodeURIComponent(base) + '.json' + ver;
    lbPending[base] = fetch(url, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        lbCache[base] = data;
        delete lbPending[base];
        return data;
      })
      .catch(function (err) {
        delete lbPending[base];
        throw err;
      });
    return lbPending[base];
  }

  function buildMergedRows(chart, mode) {
    var modes = (chart && chart.modes) || {};
    var kb = Array.isArray(modes.keyboard) ? modes.keyboard : [];
    var tc = Array.isArray(modes.touch) ? modes.touch : [];
    if (mode === 'keyboard') {
      return kb.map(function (r, i) { return Object.assign({}, r, { _m: 'KB', _rank: r.r || (i + 1) }); });
    }
    if (mode === 'touch') {
      return tc.map(function (r, i) { return Object.assign({}, r, { _m: 'Touch', _rank: r.r || (i + 1) }); });
    }
    var merged = [];
    kb.forEach(function (r) { merged.push(Object.assign({}, r, { _m: 'KB' })); });
    tc.forEach(function (r) { merged.push(Object.assign({}, r, { _m: 'Touch' })); });
    merged.sort(function (a, b) {
      if ((b.s || 0) !== (a.s || 0)) return (b.s || 0) - (a.s || 0);
      if ((b.a || 0) !== (a.a || 0)) return (b.a || 0) - (a.a || 0);
      return (Date.parse(a.t) || 0) - (Date.parse(b.t) || 0);
    });
    merged.forEach(function (r, i) { r._rank = i + 1; });
    return merged;
  }

  function computeAnalytics(rows) {
    var timed = [];
    var sum = 0;
    var topScore = 0;
    var minScore = rows.length ? (rows[0].s || 0) : 0;
    rows.forEach(function (r) {
      var s = Number(r.s || 0);
      sum += s;
      if (s > topScore) topScore = s;
      if (s < minScore) minScore = s;
      var ts = Date.parse(r.t);
      if (!isNaN(ts)) timed.push({ ts: ts, r: r });
    });
    timed.sort(function (a, b) {
      if (a.ts !== b.ts) return a.ts - b.ts;
      return (b.r.s || 0) - (a.r.s || 0);
    });

    var runningMax = -1;
    var wrSeries = [];
    var theoryCount = 0;
    var theorySeries = [];
    var firstTheoryDate = '';

    timed.forEach(function (item) {
      var r = item.r;
      var s = Number(r.s || 0);
      var player = r.n || r.u || '?';
      if (s > runningMax) {
        var prev = runningMax;
        runningMax = s;
        wrSeries.push({
          ts: item.ts,
          t: r.t,
          v: runningMax,
          delta: prev > 0 ? runningMax - prev : 0,
          n: player,
          m: r._m
        });
      }
      if (s >= 1010000) {
        theoryCount += 1;
        if (!firstTheoryDate) firstTheoryDate = r.t;
        theorySeries.push({
          ts: item.ts,
          t: r.t,
          v: theoryCount,
          n: player,
          m: r._m
        });
      }
    });

    var tMin = timed.length ? timed[0].ts : 0;
    var tMax = timed.length ? timed[timed.length - 1].ts : 0;
    if (tMin === tMax && timed.length) {
      tMin -= 86400000;
      tMax += 86400000;
    }

    return {
      total: rows.length,
      topScore: topScore,
      minScore: minScore,
      avgScore: rows.length ? Math.round(sum / rows.length) : 0,
      wrSeries: wrSeries,
      theoryCount: theoryCount,
      theorySeries: theorySeries,
      firstTheoryDate: firstTheoryDate,
      tMin: tMin,
      tMax: tMax
    };
  }

  function buildDualLineChartHtml(analytics) {
    var wr = analytics.wrSeries;
    var th = analytics.theorySeries;
    if (!wr.length) return '';

    var W = 680;
    var H = 264;
    var padL = 64;
    var padR = 44;
    var padT = 22;
    var padB = 36;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var yBase = (padT + plotH).toFixed(1);
    var tMin = analytics.tMin;
    var tMax = analytics.tMax;
    var tSpan = Math.max(1, tMax - tMin);

    var minWr = wr[0].v;
    var maxWr = wr[wr.length - 1].v;
    var y1Max = Math.max(maxWr, analytics.theoryCount > 0 ? 1010000 : maxWr);
    var rawSpan = Math.max(2000, y1Max - minWr);
    var y1Min = Math.max(0, Math.floor((minWr - rawSpan * 0.14) / 1000) * 1000);
    if (y1Max <= y1Min) y1Min = Math.max(0, y1Max - 10000);
    var y1Span = Math.max(1, y1Max - y1Min);

    var y2Max = Math.max(1, analytics.theoryCount);

    function xOf(ts) {
      return padL + ((ts - tMin) / tSpan) * plotW;
    }
    function y1Of(v) {
      return padT + plotH - ((v - y1Min) / y1Span) * plotH;
    }
    function y2Of(v) {
      return padT + plotH - (v / y2Max) * plotH;
    }

    var svg = [];
    svg.push('<svg class="lb-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('lbChartTitle')) + '">');
    svg.push('<defs>' +
      '<linearGradient id="lb-grad-wr" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#42b883" stop-opacity="0.26"/>' +
        '<stop offset="100%" stop-color="#42b883" stop-opacity="0"/>' +
      '</linearGradient>' +
      '<linearGradient id="lb-grad-th" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#f59e0b" stop-opacity="0.20"/>' +
        '<stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>' +
      '</linearGradient>' +
    '</defs>');

    // Horizontal grid & dual Y-axis ticks (deduplicate right-axis integer ticks)
    var ticks = 4;
    var seenY2 = Object.create(null);
    for (var i = 0; i <= ticks; i++) {
      var frac = i / ticks;
      var py = (padT + plotH - frac * plotH).toFixed(1);
      var v1 = Math.round(y1Min + frac * y1Span);
      var v2 = Math.round(frac * y2Max);
      var gridStroke = i === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
      var gridDash = i === 0 ? '' : ' stroke-dasharray="3,4"';
      svg.push('<line x1="' + padL + '" y1="' + py + '" x2="' + (W - padR) + '" y2="' + py + '" stroke="' + gridStroke + '"' + gridDash + ' stroke-width="1"/>');
      svg.push('<text x="' + (padL - 9) + '" y="' + (Number(py) + 3.5) + '" text-anchor="end" fill="#42b883" font-size="10.5" font-variant-numeric="tabular-nums">' + esc(fmtNum(v1)) + '</text>');
      if (!seenY2[v2]) {
        seenY2[v2] = true;
        svg.push('<text x="' + (W - padR + 9) + '" y="' + (Number(py) + 3.5) + '" text-anchor="start" fill="#f59e0b" font-size="10.5" font-variant-numeric="tabular-nums">' + esc(String(v2)) + '</text>');
      }
    }

    // X-axis date ticks
    var xTicks = 4;
    for (var xi = 0; xi <= xTicks; xi++) {
      var xf = xi / xTicks;
      var tsTick = tMin + xf * tSpan;
      var px = (padL + xf * plotW).toFixed(1);
      var label = new Date(tsTick).toISOString().slice(0, 10);
      var anchor = xi === 0 ? 'start' : (xi === xTicks ? 'end' : 'middle');
      svg.push('<line x1="' + px + '" y1="' + yBase + '" x2="' + px + '" y2="' + (Number(yBase) + 4) + '" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>');
      svg.push('<text x="' + px + '" y="' + (H - 10) + '" text-anchor="' + anchor + '" fill="#8c8c96" font-size="10.5" font-variant-numeric="tabular-nums">' + esc(label) + '</text>');
    }

    // Theory (1010000) step-after area + glow + line
    var thStartX = xOf(tMin).toFixed(1);
    var thEndX = xOf(tMax).toFixed(1);
    var thStartY = y2Of(0).toFixed(1);
    var thPath = 'M ' + thStartX + ' ' + thStartY;
    th.forEach(function (pt) {
      var px = xOf(pt.ts).toFixed(1);
      var py = y2Of(pt.v).toFixed(1);
      thPath += ' H ' + px + ' V ' + py;
    });
    thPath += ' H ' + thEndX;
    if (th.length) {
      var thArea = thPath + ' V ' + yBase + ' H ' + thStartX + ' Z';
      svg.push('<path d="' + thArea + '" fill="url(#lb-grad-th)"/>');
    }
    svg.push('<path d="' + thPath + '" fill="none" stroke="#f59e0b" stroke-opacity="0.16" stroke-width="5" stroke-linejoin="round"/>');
    svg.push('<path d="' + thPath + '" fill="none" stroke="#f59e0b" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>');

    // WR step-after area + glow + line
    var wrStartX = xOf(wr[0].ts).toFixed(1);
    var wrEndX = xOf(tMax).toFixed(1);
    var wrPath = 'M ' + wrStartX + ' ' + y1Of(wr[0].v).toFixed(1);
    wr.forEach(function (pt, idx) {
      if (idx === 0) return;
      var px = xOf(pt.ts).toFixed(1);
      var py = y1Of(pt.v).toFixed(1);
      wrPath += ' H ' + px + ' V ' + py;
    });
    wrPath += ' H ' + wrEndX;
    var wrArea = wrPath + ' V ' + yBase + ' H ' + wrStartX + ' Z';
    svg.push('<path d="' + wrArea + '" fill="url(#lb-grad-wr)"/>');
    svg.push('<path d="' + wrPath + '" fill="none" stroke="#42b883" stroke-opacity="0.18" stroke-width="5.5" stroke-linejoin="round"/>');
    svg.push('<path d="' + wrPath + '" fill="none" stroke="#42b883" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>');

    // Crosshair guide line
    svg.push('<line class="lb-crosshair" x1="0" y1="' + padT + '" x2="0" y2="' + yBase + '" stroke="rgba(255,255,255,0.24)" stroke-dasharray="3,3" stroke-width="1" visibility="hidden"/>');

    // Interactive points (WR)
    wr.forEach(function (pt) {
      var cx = xOf(pt.ts).toFixed(1);
      var cy = y1Of(pt.v).toFixed(1);
      var tip = fmtNum(pt.v) + ' · ' + pt.n + ' · ' + fmtDateTime(pt.t);
      svg.push('<circle class="lb-pt" cx="' + cx + '" cy="' + cy + '" r="4.2" fill="#42b883" stroke="#18181b" stroke-width="1.8" data-color="#42b883" data-tip="' + esc(tip) + '" tabindex="0"/>');
    });

    // Interactive points (Theory)
    th.forEach(function (pt) {
      var cx = xOf(pt.ts).toFixed(1);
      var cy = y2Of(pt.v).toFixed(1);
      var tip = '#' + pt.v + ' 1010000 · ' + pt.n + ' · ' + fmtDateTime(pt.t);
      svg.push('<circle class="lb-pt" cx="' + cx + '" cy="' + cy + '" r="3.8" fill="#f59e0b" stroke="#18181b" stroke-width="1.6" data-color="#f59e0b" data-tip="' + esc(tip) + '" tabindex="0"/>');
    });

    svg.push('</svg>');
    return svg.join('');
  }

  function renderLeaderboardSection(section, data) {
    var charts = Array.isArray(data && data.charts) ? data.charts : [];
    if (!charts.length) {
      section.innerHTML = '';
      return;
    }

    var defaultChartIdx = 0;
    for (var ci = 0; ci < charts.length; ci++) {
      if (charts[ci].difficulty === 'Cloudburst') { defaultChartIdx = ci; break; }
    }
    if (charts[defaultChartIdx] && charts[defaultChartIdx].difficulty !== 'Cloudburst') {
      defaultChartIdx = charts.length - 1;
    }
    var firstModes = (charts[defaultChartIdx] && charts[defaultChartIdx].modes) || {};
    var defaultMode = (Array.isArray(firstModes.touch) && firstModes.touch.length) ? 'touch' : 'keyboard';
    var state = {
      chartIdx: defaultChartIdx,
      mode: defaultMode
    };

    function draw() {
      var chart = charts[state.chartIdx] || charts[0];
      var rows = buildMergedRows(chart, state.mode);
      var stats = computeAnalytics(rows);
      var showLimit = rows.length;
      var visibleRows = rows;

      var diffTabs = charts.map(function (c, idx) {
        var label = c.difficulty + (c.difficultyValue ? ' ' + c.difficultyValue : '');
        return '<button type="button" class="lb-tab' + (idx === state.chartIdx ? ' active' : '') + '" data-diff="' + idx + '">' + esc(label) + '</button>';
      }).join('');

      var modes = [
        { id: 'touch', label: t('lbModeTouch') },
        { id: 'keyboard', label: t('lbModeKeyboard') }
      ];
      var modeTabs = modes.map(function (m) {
        return '<button type="button" class="lb-tab' + (m.id === state.mode ? ' active' : '') + '" data-mode="' + m.id + '">' + esc(m.label) + '</button>';
      }).join('');

      var topRow = rows[0];
      var topSub = topRow ? ((topRow.n || topRow.u) + ' · ' + fmtDateShort(topRow.t)) : '';
      var theorySub = stats.firstTheoryDate ? t('lbFirstTheory', { date: fmtDateShort(stats.firstTheoryDate) }) : t('lbNoTheory');

      var wrLogItems = stats.wrSeries.slice().reverse().map(function (w) {
        var deltaTxt = w.delta > 0 ? (' (+' + fmtNum(w.delta) + ')') : '';
        return '<li><strong>' + esc(fmtNum(w.v)) + '</strong>' + esc(deltaTxt) + ' — ' + esc(w.n) + ' <span class="lb-badge-m">' + esc(w.m) + '</span> · ' + esc(fmtDateTime(w.t)) + '</li>';
      }).join('');

      var tableRowsHtml = visibleRows.map(function (r) {
        var isTheory = Number(r.s) >= 1010000;
        var player = r.n || r.u || '';
        var modeBadge = state.mode === 'all' ? '<span class="lb-badge-m">' + esc(r._m) + '</span>' : '';
        var judge = [r.e, r.p, r.gr, r.go, r.b, r.m].map(function (v) { return v == null ? 0 : v; }).join('/');
        var replayBtn = r.rid
          ? '<a class="lb-replay-btn" href="milthm://scores/' + esc(encodeURIComponent(r.rid)) + '" title="' + esc(t('lbReplay')) + '" aria-label="' + esc(t('lbReplay')) + '">▶</a>'
          : '';
        return '<tr>' +
          '<td class="lb-num"><span class="lb-badge-r' + (isTheory ? ' theory' : '') + '">#' + r._rank + '</span>' + replayBtn + '</td>' +
          '<td>' + esc(player) + modeBadge + '</td>' +
          '<td class="lb-num">' + (isTheory ? '<strong>' + esc(fmtNum(r.s)) + '</strong>' : esc(fmtNum(r.s))) + '</td>' +
          '<td class="lb-num">' + esc((Number(r.a || 0) * 100).toFixed(2)) + '%</td>' +
          '<td class="lb-judge">' + esc(judge) + '</td>' +
          '<td>' + esc(r.v || '') + '</td>' +
          '<td class="lb-num">' + esc(fmtDateShort(r.t)) + '</td>' +
        '</tr>';
      }).join('');

      section.innerHTML =
        '<div class="lb-head">' +
          '<h2 id="leaderboard-analytics">' + esc(t('lbTitle')) + '</h2>' +
          '<span class="lb-snapshot">' + esc(t('lbSnapshotNote', { date: fmtDateShort(data.snapshotAt) || '2026-12-29' })) + '</span>' +
        '</div>' +
        '<div class="lb-controls">' +
          '<div class="lb-tabs">' + diffTabs + '</div>' +
          '<div class="lb-tabs">' + modeTabs + '</div>' +
        '</div>' +
        '<div class="lb-kpis">' +
          '<div class="lb-kpi"><div class="lb-kpi-label">' + esc(t('lbTopScore')) + '</div><div class="lb-kpi-val">' + esc(fmtNum(stats.topScore)) + '</div><div class="lb-kpi-sub">' + esc(topSub) + '</div></div>' +
          '<div class="lb-kpi"><div class="lb-kpi-label">' + esc(t('lbTheoryCount')) + '</div><div class="lb-kpi-val">' + esc(String(stats.theoryCount)) + '</div><div class="lb-kpi-sub">' + esc(theorySub) + '</div></div>' +
        '</div>' +
        '<div class="lb-chart-wrap">' +
          '<div class="lb-chart-head">' +
            '<span class="lb-chart-title">' + esc(t('lbChartTitle')) + '</span>' +
            '<div class="lb-legend">' +
              '<span class="lb-legend-item"><span class="lb-swatch lb-swatch-wr"></span>' + esc(t('lbLineWr')) + '</span>' +
              '<span class="lb-legend-item"><span class="lb-swatch lb-swatch-th"></span>' + esc(t('lbLineTheory')) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="lb-svg-box">' + buildDualLineChartHtml(stats) + '<div class="lb-tooltip"></div></div>' +
        '</div>' +
        '<div class="lb-wr-log"><div class="lb-wr-title">' + esc(t('lbWrLog')) + ' (' + stats.wrSeries.length + ')</div><ul class="lb-wr-list">' + wrLogItems + '</ul></div>' +
        '<div class="lb-table-head">' +
          '<span class="lb-table-title">' + esc(t('lbTableTitle', { n: showLimit })) + '</span>' +
        '</div>' +
        '<div class="lb-table-wrap"><table class="lb-table"><thead><tr>' +
          '<th>' + esc(t('lbRank')) + '</th>' +
          '<th>' + esc(t('lbPlayer')) + '</th>' +
          '<th>' + esc(t('lbScore')) + '</th>' +
          '<th>' + esc(t('lbAcc')) + '</th>' +
          '<th>' + esc(t('lbJudge')) + '</th>' +
          '<th>' + esc(t('lbVersion')) + '</th>' +
          '<th>' + esc(t('lbTime')) + '</th>' +
        '</tr></thead><tbody>' + tableRowsHtml + '</tbody></table></div>';

      // Bind interactive controls
      section.querySelectorAll('[data-diff]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.chartIdx = Number(btn.getAttribute('data-diff')) || 0;
          draw();
        });
      });
      section.querySelectorAll('[data-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.mode = btn.getAttribute('data-mode') || 'touch';
          draw();
        });
      });

      // Bind chart tooltip & crosshair
      var svgBox = section.querySelector('.lb-svg-box');
      var tipEl = section.querySelector('.lb-tooltip');
      var crossEl = section.querySelector('.lb-crosshair');
      if (svgBox && tipEl) {
        var showTip = function (pt) {
          var text = pt.getAttribute('data-tip');
          if (!text) return;
          var color = pt.getAttribute('data-color') || '#42b883';
          tipEl.innerHTML = '<span class="lb-tip-dot" style="background:' + esc(color) + '"></span><span>' + esc(text) + '</span>';
          tipEl.style.display = 'inline-flex';
          if (crossEl) {
            var cx = pt.getAttribute('cx');
            crossEl.setAttribute('x1', cx);
            crossEl.setAttribute('x2', cx);
            crossEl.setAttribute('visibility', 'visible');
          }
          var boxRect = svgBox.getBoundingClientRect();
          var ptRect = pt.getBoundingClientRect();
          var left = ptRect.left - boxRect.left + 12;
          var top = ptRect.top - boxRect.top - 36;
          if (left + 260 > boxRect.width) left = Math.max(4, boxRect.width - 265);
          if (top < 4) top = ptRect.bottom - boxRect.top + 8;
          tipEl.style.left = left + 'px';
          tipEl.style.top = top + 'px';
        };
        var hideTip = function () {
          tipEl.style.display = 'none';
          if (crossEl) crossEl.setAttribute('visibility', 'hidden');
        };
        svgBox.querySelectorAll('.lb-pt').forEach(function (pt) {
          pt.addEventListener('mouseenter', function () { showTip(pt); });
          pt.addEventListener('focus', function () { showTip(pt); });
          pt.addEventListener('click', function () { showTip(pt); });
          pt.addEventListener('mouseleave', hideTip);
          pt.addEventListener('blur', hideTip);
        });
      }
      buildTocFromDom();
    }

    draw();
  }

  function mountLeaderboard(contentRoot, entry) {
    if (!entry || typeof entry.file !== 'string') return;
    var m = /^song\/(.+)\.md$/.exec(entry.file);
    if (!m) return;
    var base = m[1];
    var list = NAV && NAV.leaderboardSongs;
    if (!Array.isArray(list) || list.indexOf(base) === -1) return;

    var myToken = renderToken;
    var section = document.createElement('section');
    section.className = 'lb-section';
    section.id = 'lb-section';
    section.innerHTML =
      '<div class="lb-head"><h2 id="leaderboard-analytics">' + esc(t('lbTitle')) + '</h2></div>' +
      '<div class="lb-status">' + esc(t('lbLoading')) + '</div>';
    contentRoot.appendChild(section);

    loadLeaderboard(base)
      .then(function (data) {
        if (myToken !== renderToken || !section.parentNode) return;
        renderLeaderboardSection(section, data);
      })
      .catch(function () {
        if (myToken !== renderToken || !section.parentNode) return;
        section.innerHTML =
          '<div class="lb-head"><h2 id="leaderboard-analytics">' + esc(t('lbTitle')) + '</h2></div>' +
          '<div class="lb-status">' + esc(t('lbLoadFailed')) + '</div>';
      });
  }

  function renderMarkdown(md, entry) {
    if (!mdBody) throw new Error('content 不存在');
    var token = ++renderToken;
    var safe = transformLinks(md);
    var html = marked.parse(safe, { headerIds: true, mangle: false });
    if (!html || !html.trim()) throw new Error('Markdown 渲染结果为空');
    if (token !== renderToken) return null;
    revokeTrackedMediaObjectUrls();
    mdBody.innerHTML = html;
    currentDocTitle = (entry && entry.label) || '';
    setPageTitle(entry && entry.label);
    if (mdBody.querySelector('h1')) {
      var firstH = mdBody.querySelector('h1');
      if (!currentDocTitle) currentDocTitle = firstH.textContent;
    }
    postRender(mdBody, entry);
  }

  /* ---- 页面内锚点 & 链接 ---- */
  function bindHeadingAnchors(root) {
    root.querySelectorAll('h2,h3,h4').forEach(function (h) {
      if (h.dataset.headingBound) return;
      h.dataset.headingBound = '1';
      h.classList.add('heading-anchor');
      h.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        if (window.getSelection && String(window.getSelection())) return;
        e.preventDefault();
        navigateAnchor(h.id);
      });
    });
  }

  function bindLinks(root) {
    root.querySelectorAll('a').forEach(function (a) {
      if (a.dataset.bound) return;
      a.dataset.bound = '1';
      var href = a.getAttribute('href') || '';
      if (/^\/song\//.test(currentRoute) && href === './') {
        href = '#/songs';
        a.href = href;
      }
      if (!href.startsWith('info:')) {
        try {
          var url = new URL(href, location.href);
          var wikiPath = new URL('./', location.href).pathname;
          if (url.origin === location.origin && url.pathname.startsWith(wikiPath)) {
            var value = url.searchParams.get('song') || url.searchParams.get('q');
            if (value && /(?:\/song(?:\/index\.html|\/)?|\/index\.html|\/)$/.test(url.pathname)) {
              href = routeToHash(legacySongRoute(value));
              a.href = href + (url.hash ? '#' + url.hash.slice(1) : '');
            }
          }
        } catch (_) {}
      }
      if (href.charAt(0) === '#' && href.indexOf('#/') !== 0) {
        var id = decodeSafe(href.slice(1));
        a.href = anchorUrl(id);
        a.addEventListener('click', function (e) { e.preventDefault(); navigateAnchor(id); });
      } else if (decodeSafe(href) === 'info:download') {
        a.addEventListener('click', function (e) { e.preventDefault(); downloadCurrentMarkdown(); });
      } else if (href.indexOf('info:') === 0) {
        a.addEventListener('click', function (e) { e.preventDefault(); });
        bindTooltip(a);
      }
    });
  }

  /* ---- 下载当前曲目 markdown ---- */
  function downloadCurrentMarkdown() {
    var entry = ROUTES[currentRoute];
    var base = entry && entry.file ? entry.file.replace(/^.*\//, '').replace(/\.md$/, '') : 'document';
    fetch(entry && entry.file, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    }).then(function (text) {
      var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var dl = document.createElement('a');
      dl.href = url;
      dl.download = base + '.md';
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }).catch(function (err) { console.error('下载失败：', err); });
  }

  /* One reusable card; immutable resource data and a request token prevent stale hover results. */
  var resourcePromise = null;
  var infoCard = null;
  var infoLink = null;
  var infoRequest = 0;
  var hideTimer = null;

  function decodeSafe(value) {
    try { return decodeURIComponent(value); } catch (_) { return value; }
  }

  function parseInfoKeyFromAnchor(anchor) {
    var match = decodeSafe(anchor.getAttribute('href') || '').match(/^info:info\((.*)\)$/);
    if (!match) return null;
    try {
      var args = JSON.parse('[' + match[1] + ']');
      if (args.length < 1 || args.length > 2 || args.some(function (v) { return typeof v !== 'string'; })) return null;
      return args;
    } catch (_) { return null; }
  }

  function loadResources() {
    if (!resourcePromise) {
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 12000);
      resourcePromise = fetch('../resources/resources.json', { signal: controller.signal }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).catch(function (error) { resourcePromise = null; throw new Error(error.name === 'AbortError' ? t('loadTimeout') : t('infoLoadFailed')); }).finally(function () { clearTimeout(timeout); });
    }
    return resourcePromise;
  }

  function closeInfo() {
    ++infoRequest;
    clearTimeout(hideTimer);
    if (infoCard) infoCard.hidden = true;
    if (infoLink) infoLink.setAttribute('aria-expanded', 'false');
    infoLink = null;
  }

  function scheduleInfoHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (infoCard && (infoCard.matches(':hover') || infoCard.contains(document.activeElement))) return;
      if (infoLink && (infoLink.matches(':hover') || infoLink === document.activeElement)) return;
      closeInfo();
    }, 200);
  }

  function getInfoCard() {
    if (infoCard) return infoCard;
    infoCard = document.createElement('aside');
    infoCard.id = 'wiki-info-card';
    infoCard.className = 'info-card';
    infoCard.setAttribute('role', 'dialog');
    infoCard.setAttribute('aria-label', t('infoCardLabel'));
    infoCard.hidden = true;
    infoCard.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    infoCard.addEventListener('mouseleave', scheduleInfoHide);
    infoCard.addEventListener('focusout', scheduleInfoHide);
    document.body.appendChild(infoCard);
    document.addEventListener('pointerdown', function (event) {
      if (infoLink && !infoCard.contains(event.target) && !infoLink.contains(event.target)) closeInfo();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && infoLink) {
        var link = infoLink;
        link.focus();
        closeInfo();
      }
    });
    window.addEventListener('resize', placeInfoCard);
    window.addEventListener('scroll', function (event) {
      if (!infoCard.contains(event.target)) placeInfoCard();
    }, true);
    return infoCard;
  }

  function placeInfoCard() {
    if (!infoLink || !infoCard || infoCard.hidden) return;
    var rect = infoLink.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) { closeInfo(); return; }
    var width = infoCard.offsetWidth, height = infoCard.offsetHeight;
    var left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    var top = rect.bottom + 8;
    if (top + height > window.innerHeight - 12) top = rect.top - height - 8;
    top = Math.max(12, Math.min(top, window.innerHeight - height - 12));
    infoCard.style.left = left + 'px';
    infoCard.style.top = top + 'px';
  }

  function infoShell(html) {
    var card = getInfoCard();
    card.innerHTML = '<button type="button" class="info-close" aria-label="' + esc(t('closeInfoCard')) + '">×</button>' + html;
    card.querySelector('.info-close').addEventListener('click', function () {
      var link = infoLink;
      if (link) link.focus();
      closeInfo();
    });
    card.hidden = false;
    placeInfoCard();
  }

  function normalizeInfoTitle(value) {
    return String(value).normalize('NFKC').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function displayValue(value) {
    if (Array.isArray(value)) return value.join('、');
    return value == null || value === '' ? t('noData') : String(value);
  }

  function showInfo(a) {
    var args = parseInfoKeyFromAnchor(a);
    if (!args) return;
    clearTimeout(hideTimer);
    if (infoLink && infoLink !== a) infoLink.setAttribute('aria-expanded', 'false');
    infoLink = a;
    a.setAttribute('aria-expanded', 'true');
    var request = ++infoRequest;
    infoShell('<p class="info-eyebrow">MILTHM WIKI</p><p role="status">' + esc(t('loadingInfo')) + '</p>');
    loadResources().then(function (resources) {
      if (request !== infoRequest || !a.isConnected) return;
      var title = Object.prototype.hasOwnProperty.call(resources, args[0]) ? args[0] : Object.keys(resources).find(function (key) {
        return normalizeInfoTitle(key) === normalizeInfoTitle(args[0]) || normalizeInfoTitle(resources[key].latinTitle) === normalizeInfoTitle(args[0]);
      });
      if (!title) {
        var archived = (NAV.archived || []).find(function (s) { return normalizeInfoTitle(s.name) === normalizeInfoTitle(args[0]); });
        if (!archived) throw new Error(t('songNotFound'));
        infoShell('<p class="info-eyebrow">' + esc(t('archivedDoc')) + '</p><h2>' + esc(archived.name) + '</h2><p>' + esc(t('archivedDesc')) + '</p><div class="info-actions"><a href="' + routeToHash(archived.route) + '">' + esc(t('viewArchivedDoc')) + '</a></div>');
        return;
      }
      var song = resources[title];
      var difficulty = args[1];
      var chart = difficulty && (song.difficulty || {})[difficulty];
      if (difficulty && !chart) throw new Error(t('diffNotFound'));
      var entry = SONGS.find(function (s) { return s.name === title; });
      var rows = chart ? [[t('charter'), chart.charter || chart.chartersList], [t('constant'), chart.difficultyValue], [t('duration'), chart['谱面时长']]] :
        [[t('artist'), song.artist || song.artistsList], [t('illustrator'), song.illustratorsList || song.illustrator], [t('chapter'), tChapter(song.chapter_zh_hans || song.chapter)]];
      var charts = chart ? [chart] : Object.values(song.difficulty || {});
      var bpms = [];
      charts.forEach(function (c) { (c.bpmInfo || []).forEach(function (b) { if (bpms.indexOf(b.bpm) < 0) bpms.push(b.bpm); }); });
      if (bpms.length) rows.push(['BPM', bpms.sort(function (a, b) { return a - b; }).join(' / ')]);
      var html = '<p class="info-eyebrow">' + esc(difficulty || t('songInfoEyebrow')) + '</p><h2>' + esc(title) + '</h2>';
      if (song.latinTitle && song.latinTitle !== title) html += '<p class="info-subtitle">' + esc(song.latinTitle) + '</p>';
      html += '<dl class="info-details">' + rows.map(function (row) { return '<div><dt>' + esc(row[0]) + '</dt><dd>' + esc(displayValue(row[1])) + '</dd></div>'; }).join('') + '</dl>';
      if (chart) {
        html += '<div class="info-metrics">' + [['Combo', 'combo'], ['Tap', 'tap'], ['Drag', 'drag'], ['Hold', 'hold'], ['EX', 'ex'], [t('judgedCount'), '有判数']].map(function (pair) {
          return '<div><strong>' + esc(displayValue(chart[pair[1]])) + '</strong><span>' + esc(pair[0]) + '</span></div>';
        }).join('') + '</div>';
        html += '<p class="info-subtitle">' + esc(t('judgedRatio')) + ' ' + esc(displayValue(chart['有判占比'])) + '% · ' + esc(t('singleNoteScore')) + ' ' + esc(displayValue(chart['单note'])) + '</p>';
        if (chart.error) html += '<p>' + esc(t('chartStatsWarn')) + '</p>';
      }
      var gameId = chart ? 'chartid=' + chart.chartid : song.songid;
      html += '<div class="info-actions">';
      if (entry) html += '<a href="' + routeToHash(entry.route) + '">' + esc(t('songDetails')) + '</a>';
      if (gameId) html += '<a href="https://milt.hm/songlist/All/?q=' + encodeURIComponent(gameId) + '" target="_blank" rel="noopener noreferrer">' + esc(t('openInGame')) + '</a>';
      html += '</div>';
      var tags = chart ? chart.tags : song.tags;
      if (tags && tags.length) html += '<details class="info-tags"><summary>' + esc(t('tags')) + ' · ' + tags.length + '</summary><p>' + esc(tags.join(' · ')) + '</p></details>';
      infoShell(html);
    }).catch(function (error) {
      if (request !== infoRequest) return;
      infoShell('<p role="status">' + esc(error.message) + '</p><button type="button" class="info-retry">' + esc(t('retry')) + '</button>');
      infoCard.querySelector('.info-retry').addEventListener('click', function () { showInfo(a); });
    });
  }

  function bindTooltip(a) {
    if (!parseInfoKeyFromAnchor(a)) return;
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('aria-controls', 'wiki-info-card');
    a.setAttribute('aria-expanded', 'false');
    a.addEventListener('mouseenter', function () { showInfo(a); });
    a.addEventListener('mouseleave', scheduleInfoHide);
    a.addEventListener('focus', function () { showInfo(a); });
    a.addEventListener('blur', scheduleInfoHide);
    a.addEventListener('click', function (event) { event.preventDefault(); showInfo(a); });
    a.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' && infoCard && !infoCard.hidden) {
        event.preventDefault(); infoCard.querySelector('button').focus();
      }
    });
  }

  function bindInfoLinks(root) {
    if (root.querySelector('a[href^="info:"]')) loadResources().catch(function () {});
  }

  /* ---- wiki 图片占位（song 页面） ---- */
  var MEDIA_ENDPOINTS = [
    { name: 'storage.mhtl.im', url: 'https://storage.mhtl.im/' },
    { name: 'GitHub Raw', url: 'https://raw.githubusercontent.com/4everDimensions/mhtlim-static-files/main/public/' },
    { name: 'ghproxy.net', url: 'https://ghproxy.net/https://raw.githubusercontent.com/4everDimensions/mhtlim-static-files/main/public/' },
    { name: 'gh-proxy.com', url: 'https://gh-proxy.com/https://raw.githubusercontent.com/4everDimensions/mhtlim-static-files/main/public/' }
  ];
  var MEDIA_TIMEOUT = 5000;
  var mediaToken = 0;
  var trackedUrls = new Set();

  function revokeTrackedMediaObjectUrls() {
    trackedUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    trackedUrls.clear();
  }

  function inferMime(name) {
    var n = String(name || '').toLowerCase();
    if (n.indexOf('.avif') >= 0) return 'image/avif';
    if (n.indexOf('.webp') >= 0) return 'image/webp';
    if (n.indexOf('.png') >= 0) return 'image/png';
    if (n.indexOf('.jpg') >= 0 || n.indexOf('.jpeg') >= 0) return 'image/jpeg';
    if (n.indexOf('.gif') >= 0) return 'image/gif';
    return 'application/octet-stream';
  }

  function fetchBlob(url, timeout) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = null;
    var signal = ctrl ? ctrl.signal : undefined;
    if (ctrl && timeout > 0) timer = setTimeout(function () { ctrl.abort(); }, timeout);
    return fetch(url, { cache: 'no-store', signal: signal }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.blob();
    }).then(function (b) {
      if (ctrl && timer) clearTimeout(timer);
      if (!b || b.size <= 0) throw new Error('空文件');
      if (!b.type) b = new Blob([b], { type: inferMime(url) });
      return b;
    }).catch(function (e) {
      if (ctrl && timer) clearTimeout(timer);
      throw e;
    });
  }

  function hydrateWikiMedia(root) {
    var nodes = root.querySelectorAll('div.wiki-img[file]');
    if (!nodes.length) return;
    var token = ++mediaToken;
    nodes.forEach(function (node) {
      var filePath = String(node.getAttribute('file') || '').trim();
      if (!filePath) return;
      node.innerHTML = '<div class="loading-container">' + esc(t('loadingImage')) + esc(filePath) + '</div>';
      var done = false;
      (function attempt(i) {
        if (token !== mediaToken || !node.isConnected) return;
        if (i >= MEDIA_ENDPOINTS.length) {
          node.innerHTML = '<div class="error-container">' + esc(t('imageLoadFailed')) + esc(filePath) + '</div>';
          return;
        }
        var src = MEDIA_ENDPOINTS[i];
        var url = src.url + filePath;
        var tm = i < MEDIA_ENDPOINTS.length - 1 ? MEDIA_TIMEOUT : 0;
        fetchBlob(url, tm).then(function (blob) {
          if (token !== mediaToken || !node.isConnected) return;
          var url2 = URL.createObjectURL(blob);
          trackedUrls.add(url2);
          node.innerHTML = '';
          var img = document.createElement('img');
          img.src = url2;
          img.alt = String(filePath).replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
          img.loading = 'lazy';
          img.decoding = 'async';
          node.appendChild(img);
        }).catch(function () { attempt(i + 1); });
      })(0);
    });
  }

  /* ---- Reality 对照表小工具 ---- */
  function findScore(constant, target) {
    if (target <= 0) return 600000;
    if (target > constant + 1.5) return 'Unable to deduce points';
    if (target >= constant) {
      if (target === constant + 1.5) return 1000000;
      return Math.ceil(850000 + (target - constant) * 100000);
    }
    if (target >= Math.max(0, 0.5 * constant - 1.5)) {
      var denom = constant / 300000 + 1 / 100000;
      return Math.min(Math.ceil((target + constant * 11 / 6 + 8.5) / denom), 849999);
    }
    if (Math.abs(constant - 3) < 1e-6) return 600000;
    return Math.min(Math.ceil(600000 + (target * 200000) / (constant - 3)), 699999);
  }

  function updateRealityOutput() {
    var input = document.getElementById('constantInput');
    var output = document.getElementById('output');
    if (!input || !output) return;
    if (input.value === '') {
      output.textContent = t('realityPlaceholder');
      return;
    }
    var c = parseFloat(input.value);
    var result = 'reality\tscore\n';
    var data = [];
    for (var r = 0; r <= c + 1.5; r += 0.01) {
      data.push({ r: r.toFixed(2), s: findScore(c, parseFloat(r.toFixed(2))) });
    }
    for (var i = data.length - 1; i >= 0; i--) {
      result += data[i].r + '\t' + data[i].s + '\n';
    }
    output.textContent = result;
  }

  function wireRealityTool() {
    var input = document.getElementById('constantInput');
    var output = document.getElementById('output');
    if (!input) return;
    input.removeAttribute('oninput');
    input.addEventListener('input', updateRealityOutput);
    updateRealityOutput();
  }

  /* ---- 其他 ---- */
  var renderToken = 0;
  var katexTimer = null;

  function resizeKatex() {
    var w = (mdBody || document.body).clientWidth;
    document.querySelectorAll('.katex-display').forEach(function (e) {
      e.style.fontSize = '';
      var actual = e.scrollWidth;
      if (actual > w) {
        var fs = parseFloat(getComputedStyle(e).fontSize);
        e.style.fontSize = (fs * w / actual) + 'px';
      }
    });
  }

  function onResize() { if (katexTimer) clearTimeout(katexTimer); katexTimer = setTimeout(resizeKatex, 120); }

  function buildPageHead() {
    var el = document.createElement('div');
    el.className = 'page-head';
    el.id = 'pageHead';
    var left = document.createElement('div');
    left.className = 'page-head-left';
    var menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'top-btn menu-btn';
    menuBtn.id = 'menuBtn';
    menuBtn.textContent = '\u2630';
    menuBtn.setAttribute('aria-label', t('openMenu'));
    menuBtn.addEventListener('click', openSidebar);
    left.appendChild(menuBtn);
    var span = document.createElement('span');
    span.id = 'pageTitle';
    span.textContent = 'Milthm Wiki';
    left.appendChild(span);
    el.appendChild(left);
    var right = document.createElement('div');
    right.className = 'page-head-right';
    var langSelect = document.createElement('select');
    langSelect.id = 'wikiLangSelect';
    langSelect.className = 'top-btn wiki-lang-select';
    langSelect.setAttribute('aria-label', t('langLabel'));
    (I18N.languages || []).forEach(function (item) {
      var opt = document.createElement('option');
      opt.value = item.code;
      opt.textContent = item.label;
      opt.selected = item.code === currentLang;
      langSelect.appendChild(opt);
    });
    langSelect.addEventListener('change', function () { setLanguage(langSelect.value); });
    right.appendChild(langSelect);
    var tocBtn = document.createElement('button');
    tocBtn.className = 'top-btn toc-btn';
    tocBtn.id = 'tocBtn';
    tocBtn.textContent = t('tocTitle');
    tocBtn.setAttribute('aria-label', t('openToc'));
    tocBtn.addEventListener('click', function () {
      if (tocPanel && tocPanel.classList.contains('on')) closeTocPanel();
      else openTocPanel();
    });
    right.appendChild(tocBtn);
    el.appendChild(right);
    return el;
  }

  /* ---------------- 导航 ---------------- */
  function nav(route) {
    var target = routeToHash(route);
    if (target === (window.location.hash || '') ||
        (target === '#/' && !window.location.hash)) {
      route = String(route || '').replace(/^\/+/, '');
      renderPage('/' + route, '');
      return;
    }
    window.location.hash = target;
  }

  function routeToHash(route) {
    var r = String(route || '').replace(/^\/+/, '');
    return r ? '#/' + r : '#/';
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    registerRoutes();
    content = $('content');
    buildSidebar();
    buildTocPanel();

    $('scrim').addEventListener('click', function () { closeSidebar(); closeTocPanel(); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { closeSidebar(); closeTocPanel(); }
    });
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', scheduleTocScrollUpdate, { passive: true });

    applySidebarDefaults();
    var mqHandler = function () { applySidebarDefaults(); onResize(); };
    if (DESKTOP_MQ.addEventListener) DESKTOP_MQ.addEventListener('change', mqHandler);
    else if (DESKTOP_MQ.addListener) DESKTOP_MQ.addListener(mqHandler);

    if (typeof marked !== 'undefined' && typeof markedKatex !== 'undefined') {
      try { marked.use(markedKatex()); } catch (e) {}
    }

    // 初始化内容区：顶部标题条 + 正文容器
    function initContent() {
      content.appendChild(buildPageHead());
      mdBody = document.createElement('div');
      mdBody.id = 'mdBody';
      mdBody.className = 'markdown-body';
      content.appendChild(mdBody);
    }

    // 初次进入：隐藏 loading
    var loading = $('loading');
    function start() {
      if (!content.firstChild) initContent();
      if (loading) loading.style.display = 'none';
      migrateLegacyQuery();
      var p = parseHash();
      renderPage(p.route, p.anchor);
    }

    window.addEventListener('hashchange', function () {
      if (!content.firstChild) initContent();
      closeInfo();
      var p = parseHash();
      if (p.route === renderedRoute) { if (p.anchor) scrollToAnchor(p.anchor); else window.scrollTo(0, 0); }
      else renderPage(p.route, p.anchor);
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
