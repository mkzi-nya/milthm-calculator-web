/**
 * @fileoverview Save file parsers for MilthmCalc:
 * SQLite (`saves.db` / `data.db`), JSON, XML (`shared_prefs`),
 * Linux `prefs`, Windows `.reg`, and PNG with appended `userdata:`.
 */
(function (root, factory) {
  const realityMod =
    typeof module === 'object' && module.exports
      ? require('./reality.js')
      : root.MilthmCalc && root.MilthmCalc.reality;
  const sqliteLiteMod =
    typeof module === 'object' && module.exports
      ? require('./sqlite-lite.js')
      : root.MilthmCalc && root.MilthmCalc.sqliteLite;
  const api = factory(realityMod, sqliteLiteMod);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.parsers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (realityMod, sqliteLiteMod) {
  'use strict';

  const USERDATA_MARKER = 'userdata:';
  let sqlEnginePromise = null;

  /**
   * Lazily loads `sql-wasm.js` (if not already present) and initializes the sql.js WASM engine.
   *
   * @param {object} [options]
   * @param {string} [options.scriptPath='./js/sql-wasm.js']
   * @param {string} [options.wasmPath='./js/sql-wasm.wasm']
   * @param {string} [options.basePath='./js/']
   * @param {Function} [options.onStatus]
   * @returns {Promise<object>}
   */
  async function initSqlEngine(options = {}) {
    if (sqlEnginePromise) return sqlEnginePromise;

    const scriptPath = options.scriptPath || './js/sql-wasm.js';
    const wasmPath = options.wasmPath || './js/sql-wasm.wasm';
    const basePath = options.basePath || './js/';

    if (typeof options.onStatus === 'function') {
      options.onStatus('正在加载 SQL 加载器...');
    }

    sqlEnginePromise = (async () => {
      if (typeof globalThis.initSqlJs !== 'function') {
        const loader = globalThis.MilthmCalc?.assets?.loadScriptOnce;
        if (typeof loader === 'function') {
          await loader(scriptPath);
        }
      }
      if (typeof globalThis.initSqlJs !== 'function') {
        throw new Error('sql.js (initSqlJs) is not loaded');
      }
      const response = await fetch(wasmPath);
      if (!response.ok) {
        throw new Error(`Failed to fetch SQLite WASM (${response.status})`);
      }
      const wasmBinary = await response.arrayBuffer();
      return globalThis.initSqlJs({
        locateFile: filename => `${basePath}${filename}`,
        wasmBinary
      });
    })();

    sqlEnginePromise.catch(() => {
      sqlEnginePromise = null;
    });

    return sqlEnginePromise;
  }

  /**
   * Decodes a hexadecimal byte string into UTF-8 text (stripping trailing NUL bytes).
   *
   * @param {string} hexString
   * @returns {string}
   */
  function hexToUtf8(hexString) {
    const cleaned = String(hexString || '').replace(/[^0-9a-fA-F]/g, '');
    const byteCount = Math.floor(cleaned.length / 2);
    const bytes = new Uint8Array(byteCount);
    for (let i = 0; i < byteCount; i += 1) {
      bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
    }
    const decoded = new TextDecoder('utf-8').decode(bytes);
    return decoded.replace(/\0+$/, '');
  }

  /**
   * Decodes a Base64 string into UTF-8 text cleanly (preserving non-ASCII characters).
   *
   * @param {string} base64Text
   * @returns {string}
   */
  function base64ToUtf8(base64Text) {
    const cleaned = String(base64Text || '').trim();
    if (!cleaned) return '';
    if (typeof Buffer === 'function') {
      return Buffer.from(cleaned, 'base64').toString('utf8');
    }
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  }

  /**
   * Lists all table names in a sql.js database instance.
   * @param {object} db
   * @returns {string[]}
   */
  function getAllTables(db) {
    const tables = [];
    const stmt = db.prepare("SELECT name FROM sqlite_master WHERE type='table'");
    try {
      while (stmt.step()) {
        tables.push(stmt.getAsObject().name);
      }
    } finally {
      stmt.free();
    }
    return tables;
  }

  /**
   * Extracts all rows from the `scores` table of a `data.db` database.
   * @param {object} db
   * @returns {Array<object>}
   */
  function extractScoresTable(db) {
    const scores = [];
    const stmt = db.prepare('SELECT * FROM scores');
    try {
      while (stmt.step()) {
        scores.push(stmt.getAsObject());
      }
    } finally {
      stmt.free();
    }
    return scores;
  }

  /**
   * Parses a Milthm SQLite save (`saves.db`) or history database (`data.db`)
   * using the zero-dependency pure-JS B-tree reader (0 KB WASM download).
   *
   * @param {ArrayBuffer|Uint8Array} buffer
   * @returns {{ kind: 'saves', jsonText: string } | { kind: 'history', scores: Array<object> }}
   */
  function parseDatabaseBufferLite(buffer) {
    if (!sqliteLiteMod) {
      throw new Error('sqlite-lite module is not loaded');
    }
    const db = sqliteLiteMod.openReadOnly(buffer);
    const tables = db.getTableNames();

    if (tables.includes('kv')) {
      const rows = db.readTable('kv');
      const byKey = new Map();
      for (const row of rows) {
        if (row && row.key != null) byKey.set(String(row.key), row.value);
      }
      for (const key of ['PlayerFileV2', 'PlayerFile']) {
        if (!byKey.has(key)) continue;
        const cell = byKey.get(key);
        const rawValue =
          cell instanceof Uint8Array
            ? new TextDecoder('utf-8').decode(cell)
            : String(cell ?? '');
        const extracted = realityMod.extractJsonObject(rawValue);
        if (extracted) {
          return { kind: 'saves', jsonText: extracted };
        }
      }
      const err = new Error(
        '未找到有效的 PlayerFile/PlayerFileV2 存档数据 / No valid PlayerFile JSON found in database.'
      );
      err.isLogicalError = true;
      throw err;
    }

    if (tables.includes('scores')) {
      return { kind: 'history', scores: db.readTable('scores') };
    }

    const err = new Error(
      "数据库不包含 'kv' 或 'scores' 表，无法解析 / Database contains neither 'kv' nor 'scores' table."
    );
    err.isLogicalError = true;
    throw err;
  }

  /**
   * Parses a Milthm SQLite save (`saves.db`) or history database (`data.db`) via sql.js.
   * Guarantees `db.close()` is called to avoid WASM heap leaks.
   *
   * @param {ArrayBuffer|Uint8Array} buffer
   * @param {object} SQL - Initialized sql.js module.
   * @returns {{ kind: 'saves', jsonText: string } | { kind: 'history', scores: Array<object> }}
   */
  function parseDatabaseBuffer(buffer, SQL) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const db = new SQL.Database(bytes);
    try {
      const tables = getAllTables(db);

      if (tables.includes('kv')) {
        const candidateKeys = ['PlayerFileV2', 'PlayerFile'];
        for (const key of candidateKeys) {
          const results = db.exec(`SELECT value FROM kv WHERE key='${key}'`);
          if (results.length === 0 || results[0].values.length === 0) continue;
          const cell = results[0].values[0][0];
          const rawValue =
            cell instanceof Uint8Array
              ? new TextDecoder('utf-8').decode(cell)
              : String(cell ?? '');
          const extracted = realityMod.extractJsonObject(rawValue);
          if (extracted) {
            return { kind: 'saves', jsonText: extracted };
          }
        }
        throw new Error(
          '未找到有效的 PlayerFile/PlayerFileV2 存档数据 / No valid PlayerFile JSON found in database.'
        );
      }

      if (tables.includes('scores')) {
        return { kind: 'history', scores: extractScoresTable(db) };
      }

      throw new Error(
        "数据库不包含 'kv' 或 'scores' 表，无法解析 / Database contains neither 'kv' nor 'scores' table."
      );
    } finally {
      db.close();
    }
  }

  /**
   * Extracts appended `userdata:<json>` from a score sheet PNG binary buffer (UTF-8 safe).
   *
   * @param {ArrayBuffer|Uint8Array} buffer
   * @returns {string}
   */
  function parsePngUserData(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const marker = new TextEncoder().encode(USERDATA_MARKER);

    let matchIndex = -1;
    // Search from the end backwards because userdata is appended after the PNG IEND chunk.
    for (let i = bytes.length - marker.length; i >= 0; i -= 1) {
      let matched = true;
      for (let j = 0; j < marker.length; j += 1) {
        if (bytes[i + j] !== marker[j]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        matchIndex = i + marker.length;
        break;
      }
    }

    if (matchIndex === -1) {
      throw new Error('未找到 userdata 数据！/ Could not find embedded userdata in PNG.');
    }

    const decoded = new TextDecoder('utf-8').decode(bytes.subarray(matchIndex)).trim();
    const extracted = realityMod.extractJsonObject(decoded);
    return extracted || decoded;
  }

  /**
   * Extracts `PlayerFile` JSON from a Windows `.reg` export.
   *
   * @param {string} regContent
   * @returns {string}
   */
  function parseRegSave(regContent) {
    const match = String(regContent || '').match(
      /"PlayerFile(?:V2)?_h\d+"\s*=\s*hex:((?:[0-9a-fA-F]{2},?[\\\r\n\s]*)+)/
    );
    if (!match) {
      throw new Error('未找到 PlayerFile 键或值格式不正确 / Could not find PlayerFile entry in .reg file.');
    }
    const decoded = hexToUtf8(match[1]);
    return realityMod.extractJsonObject(decoded) || decoded;
  }

  /**
   * Extracts `PlayerFile` JSON from an Android `shared_prefs` `.xml` file.
   *
   * @param {string} xmlContent
   * @returns {string}
   */
  function parseXmlSave(xmlContent) {
    const text = String(xmlContent || '');
    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      const node =
        doc.querySelector('string[name="PlayerFileV2"]') ||
        doc.querySelector('string[name="PlayerFile"]');
      if (node && node.textContent) {
        return decodeURIComponent(node.textContent);
      }
    } else {
      const match = text.match(/<string\s+name="PlayerFile(?:V2)?"[^>]*>([\s\S]*?)<\/string>/);
      if (match && match[1]) {
        return decodeURIComponent(match[1]);
      }
    }
    throw new Error('未找到 <string name="PlayerFile"> 标签 / Missing PlayerFile tag in XML.');
  }

  /**
   * Extracts `PlayerFile` JSON from a Linux Unity `prefs` XML file.
   *
   * @param {string} prefsContent
   * @returns {string}
   */
  function parsePrefsSave(prefsContent) {
    const text = String(prefsContent || '');
    let encoded = null;
    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      const node =
        doc.querySelector('pref[name="PlayerFileV2"][type="string"]') ||
        doc.querySelector('pref[name="PlayerFile"][type="string"]');
      if (node && node.textContent) encoded = node.textContent;
    } else {
      const match = text.match(
        /<pref\s+name="PlayerFile(?:V2)?"\s+type="string"[^>]*>([\s\S]*?)<\/pref>/
      );
      if (match && match[1]) encoded = match[1];
    }

    if (!encoded) {
      throw new Error('未找到 <pref name="PlayerFile" type="string"> 标签 / Missing PlayerFile tag in prefs.');
    }
    const decoded = base64ToUtf8(encoded);
    return realityMod.extractJsonObject(decoded) || decoded;
  }

  /**
   * Parses a browser-selected `File` asynchronously across all supported Milthm save formats.
   *
   * @param {File} file
   * @param {{ onStatus?: (msg: string) => void }} [options]
   * @returns {Promise<{ kind: 'saves'|'history', jsonText?: string, scores?: Array<object> }>}
   */
  async function parseUploadedFile(file, options = {}) {
    if (!file) {
      throw new Error('未选择文件 / No file selected.');
    }

    const fileName = String(file.name || '').toLowerCase();

    if (fileName.endsWith('.db')) {
      const buffer = await file.arrayBuffer();
      if (sqliteLiteMod && sqliteLiteMod.isSqliteDatabase(buffer)) {
        try {
          return parseDatabaseBufferLite(buffer);
        } catch (liteErr) {
          if (liteErr?.isLogicalError) throw liteErr;
          console.warn('[MilthmCalc] sqlite-lite fallback to sql.js WASM:', liteErr);
        }
      }
      const SQL = await initSqlEngine({ onStatus: options.onStatus });
      return parseDatabaseBuffer(buffer, SQL);
    }

    if (fileName.endsWith('.png')) {
      const buffer = await file.arrayBuffer();
      return { kind: 'saves', jsonText: parsePngUserData(buffer) };
    }

    const text = await file.text();

    if (fileName.endsWith('.json')) {
      const extracted = realityMod.extractJsonObject(text);
      if (!extracted) {
        throw new Error('提取 JSON 数据失败！/ Failed to extract JSON data.');
      }
      return { kind: 'saves', jsonText: extracted };
    }

    if (fileName.endsWith('.xml')) {
      return { kind: 'saves', jsonText: parseXmlSave(text) };
    }

    if (fileName === 'prefs' || fileName.endsWith('/prefs')) {
      return { kind: 'saves', jsonText: parsePrefsSave(text) };
    }

    if (fileName.endsWith('.reg')) {
      return { kind: 'saves', jsonText: parseRegSave(text) };
    }

    if (fileName.endsWith('.txt')) {
      return { kind: 'saves', jsonText: text };
    }

    throw new Error('不支持的文件类型！/ Unsupported file type.');
  }

  return Object.freeze({
    initSqlEngine,
    hexToUtf8,
    base64ToUtf8,
    getAllTables,
    extractScoresTable,
    parseDatabaseBufferLite,
    parseDatabaseBuffer,
    parsePngUserData,
    parseRegSave,
    parseXmlSave,
    parsePrefsSave,
    parseUploadedFile
  });
});
