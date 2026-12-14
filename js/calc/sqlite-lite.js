/**
 * @fileoverview Zero-dependency pure-JavaScript SQLite 3 read-only B-tree reader.
 *
 * Reads `sqlite_master` and table B-trees (including interior pages, leaf pages,
 * overflow page chains, all SQLite serial types, and `INTEGER PRIMARY KEY` rowid
 * aliases) directly from a `Uint8Array` / `ArrayBuffer` without downloading or
 * instantiating the 686 KB `sql-wasm` WebAssembly runtime.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.sqliteLite = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SQLITE_MAGIC = 'SQLite format 3\0';
  const PAGE_TYPE_TABLE_INTERIOR = 0x05;
  const PAGE_TYPE_TABLE_LEAF = 0x0d;

  const TABLE_CONSTRAINT_STARTERS = new Set([
    'constraint',
    'primary',
    'unique',
    'check',
    'foreign'
  ]);

  /**
   * Checks whether `buffer` starts with the 16-byte SQLite 3 magic header.
   * @param {ArrayBuffer|Uint8Array} buffer
   * @returns {boolean}
   */
  function isSqliteDatabase(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer || 0);
    if (bytes.length < 100) return false;
    for (let i = 0; i < SQLITE_MAGIC.length; i += 1) {
      if (bytes[i] !== SQLITE_MAGIC.charCodeAt(i)) return false;
    }
    return true;
  }

  /**
   * Reads a SQLite big-endian variable-length integer (1–9 bytes).
   * @param {Uint8Array} buf
   * @param {number} offset
   * @returns {{ value: number, nextOffset: number }}
   */
  function readVarint(buf, offset) {
    let val = 0;
    for (let i = 0; i < 8; i += 1) {
      const b = buf[offset + i];
      val = val * 128 + (b & 0x7f);
      if ((b & 0x80) === 0) {
        return { value: val, nextOffset: offset + i + 1 };
      }
    }
    const last = buf[offset + 8];
    val = val * 256 + last;
    return { value: val, nextOffset: offset + 9 };
  }

  function readUint16BE(buf, offset) {
    return (buf[offset] << 8) | buf[offset + 1];
  }

  function readUint32BE(buf, offset) {
    return (
      ((buf[offset] << 24) >>> 0) +
      (buf[offset + 1] << 16) +
      (buf[offset + 2] << 8) +
      buf[offset + 3]
    );
  }

  function readSignedIntBE(buf, offset, length) {
    if (length === 1) {
      const v = buf[offset];
      return v >= 0x80 ? v - 0x100 : v;
    }
    if (length === 2) {
      const v = (buf[offset] << 8) | buf[offset + 1];
      return v >= 0x8000 ? v - 0x10000 : v;
    }
    if (length === 3) {
      const v = (buf[offset] << 16) | (buf[offset + 1] << 8) | buf[offset + 2];
      return v >= 0x800000 ? v - 0x1000000 : v;
    }
    if (length === 4) {
      return (
        (buf[offset] << 24) |
        (buf[offset + 1] << 16) |
        (buf[offset + 2] << 8) |
        buf[offset + 3]
      );
    }
    if (length === 6) {
      const high = (buf[offset] << 8) | buf[offset + 1];
      const signedHigh = high >= 0x8000 ? high - 0x10000 : high;
      const low = readUint32BE(buf, offset + 2);
      return signedHigh * 0x100000000 + low;
    }
    if (length === 8) {
      const view = new DataView(buf.buffer, buf.byteOffset + offset, 8);
      if (typeof view.getBigInt64 === 'function') {
        const big = view.getBigInt64(0, false);
        return Number(big);
      }
      const hi = view.getInt32(0, false);
      const lo = view.getUint32(4, false);
      return hi * 0x100000000 + lo;
    }
    return 0;
  }

  function decodeText(bytes, encodingCode) {
    const label = encodingCode === 2 ? 'utf-16le' : encodingCode === 3 ? 'utf-16be' : 'utf-8';
    return new TextDecoder(label).decode(bytes);
  }

  /**
   * Parses column names (and detects any `INTEGER PRIMARY KEY` rowid alias)
   * from a SQLite `CREATE TABLE` DDL statement.
   *
   * @param {string} sql
   * @returns {{ columns: string[], rowidAliasIndex: number }}
   */
  function parseCreateTableColumns(sql) {
    if (typeof sql !== 'string') return { columns: [], rowidAliasIndex: -1 };
    const openIdx = sql.indexOf('(');
    const closeIdx = sql.lastIndexOf(')');
    if (openIdx === -1 || closeIdx <= openIdx) return { columns: [], rowidAliasIndex: -1 };

    const body = sql.slice(openIdx + 1, closeIdx);
    const defs = [];
    let depth = 0;
    let quote = null;
    let start = 0;

    for (let i = 0; i < body.length; i += 1) {
      const ch = body[i];
      if (quote) {
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
      } else if (ch === '[') {
        quote = ']';
      } else if (ch === '(') {
        depth += 1;
      } else if (ch === ')') {
        depth = Math.max(0, depth - 1);
      } else if (ch === ',' && depth === 0) {
        defs.push(body.slice(start, i).trim());
        start = i + 1;
      }
    }
    const tail = body.slice(start).trim();
    if (tail) defs.push(tail);

    const columns = [];
    let rowidAliasIndex = -1;

    for (const def of defs) {
      if (!def) continue;
      let colName = '';
      let rest = '';

      if (def[0] === '"' || def[0] === '`' || def[0] === "'") {
        const q = def[0];
        const endQ = def.indexOf(q, 1);
        if (endQ === -1) continue;
        colName = def.slice(1, endQ);
        rest = def.slice(endQ + 1);
      } else if (def[0] === '[') {
        const endB = def.indexOf(']', 1);
        if (endB === -1) continue;
        colName = def.slice(1, endB);
        rest = def.slice(endB + 1);
      } else {
        const m = def.match(/^([^\s(,]+)([\s\S]*)$/);
        if (!m) continue;
        colName = m[1];
        rest = m[2];
        if (TABLE_CONSTRAINT_STARTERS.has(colName.toLowerCase())) continue;
      }

      const idx = columns.length;
      columns.push(colName);
      if (/\binteger\b[\s\S]*\bprimary\s+key\b/i.test(rest) && !/\bdesc\b/i.test(rest)) {
        rowidAliasIndex = idx;
      }
    }

    return { columns, rowidAliasIndex };
  }

  /**
   * Decodes a SQLite record payload into an array of column values.
   *
   * @param {Uint8Array} payload
   * @param {number} encodingCode
   * @returns {Array<*>}
   */
  function decodeRecord(payload, encodingCode) {
    const hdr = readVarint(payload, 0);
    const headerSize = hdr.value;
    let pos = hdr.nextOffset;
    const serialTypes = [];

    while (pos < headerSize) {
      const st = readVarint(payload, pos);
      serialTypes.push(st.value);
      pos = st.nextOffset;
    }

    let valPos = headerSize;
    const values = new Array(serialTypes.length);

    for (let i = 0; i < serialTypes.length; i += 1) {
      const st = serialTypes[i];
      if (st === 0) {
        values[i] = null;
      } else if (st === 1) {
        values[i] = readSignedIntBE(payload, valPos, 1);
        valPos += 1;
      } else if (st === 2) {
        values[i] = readSignedIntBE(payload, valPos, 2);
        valPos += 2;
      } else if (st === 3) {
        values[i] = readSignedIntBE(payload, valPos, 3);
        valPos += 3;
      } else if (st === 4) {
        values[i] = readSignedIntBE(payload, valPos, 4);
        valPos += 4;
      } else if (st === 5) {
        values[i] = readSignedIntBE(payload, valPos, 6);
        valPos += 6;
      } else if (st === 6) {
        values[i] = readSignedIntBE(payload, valPos, 8);
        valPos += 8;
      } else if (st === 7) {
        const view = new DataView(payload.buffer, payload.byteOffset + valPos, 8);
        values[i] = view.getFloat64(0, false);
        valPos += 8;
      } else if (st === 8) {
        values[i] = 0;
      } else if (st === 9) {
        values[i] = 1;
      } else if (st >= 12 && st % 2 === 0) {
        const len = (st - 12) / 2;
        values[i] = payload.slice(valPos, valPos + len);
        valPos += len;
      } else if (st >= 13 && st % 2 === 1) {
        const len = (st - 13) / 2;
        values[i] = decodeText(payload.subarray(valPos, valPos + len), encodingCode);
        valPos += len;
      } else {
        throw new Error(`Unsupported SQLite serial type: ${st}`);
      }
    }

    return values;
  }

  /**
   * Opens a SQLite 3 binary buffer for read-only table traversal.
   *
   * @param {ArrayBuffer|Uint8Array} buffer
   */
  function openReadOnly(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer || 0);
    if (!isSqliteDatabase(bytes)) {
      throw new Error('Not a valid SQLite 3 database file');
    }

    const rawPageSize = readUint16BE(bytes, 16);
    const pageSize = rawPageSize === 1 ? 65536 : rawPageSize;
    const reservedSpace = bytes[20];
    const usableSize = pageSize - reservedSpace;
    const encodingCode = readUint32BE(bytes, 56) || 1;
    const totalPages = Math.floor(bytes.length / pageSize);

    function assembleTableLeafPayload(payloadSize, inlineStart) {
      const maxLocal = usableSize - 35;
      if (payloadSize <= maxLocal) {
        return bytes.subarray(inlineStart, inlineStart + payloadSize);
      }

      const minLocal = Math.floor(((usableSize - 12) * 32) / 255) - 23;
      const k = minLocal + ((payloadSize - minLocal) % (usableSize - 4));
      const inlineLen = k <= maxLocal ? k : minLocal;

      const out = new Uint8Array(payloadSize);
      out.set(bytes.subarray(inlineStart, inlineStart + inlineLen), 0);

      let written = inlineLen;
      let overflowPage = readUint32BE(bytes, inlineStart + inlineLen);
      const maxChunk = usableSize - 4;
      let hops = 0;

      while (overflowPage !== 0 && written < payloadSize) {
        hops += 1;
        if (overflowPage > totalPages || hops > totalPages + 1) {
          throw new Error(`Corrupted SQLite overflow chain at page ${overflowPage}`);
        }
        const pageOffset = (overflowPage - 1) * pageSize;
        const nextPage = readUint32BE(bytes, pageOffset);
        const take = Math.min(payloadSize - written, maxChunk);
        out.set(bytes.subarray(pageOffset + 4, pageOffset + 4 + take), written);
        written += take;
        overflowPage = nextPage;
      }

      if (written !== payloadSize) {
        throw new Error(`Truncated SQLite overflow payload (${written}/${payloadSize})`);
      }
      return out;
    }

    function readBTreeTable(rootPage) {
      const rows = [];
      const visited = new Set();

      function walk(pageNum) {
        if (pageNum < 1 || pageNum > totalPages || visited.has(pageNum)) return;
        visited.add(pageNum);

        const pageOffset = (pageNum - 1) * pageSize;
        const headerOffset = pageNum === 1 ? pageOffset + 100 : pageOffset;
        const pageType = bytes[headerOffset];
        const cellCount = readUint16BE(bytes, headerOffset + 3);

        if (pageType === PAGE_TYPE_TABLE_INTERIOR) {
          const rightMostChild = readUint32BE(bytes, headerOffset + 8);
          const ptrStart = headerOffset + 12;
          for (let i = 0; i < cellCount; i += 1) {
            const cellOffset = pageOffset + readUint16BE(bytes, ptrStart + i * 2);
            const leftChild = readUint32BE(bytes, cellOffset);
            walk(leftChild);
          }
          walk(rightMostChild);
        } else if (pageType === PAGE_TYPE_TABLE_LEAF) {
          const ptrStart = headerOffset + 8;
          for (let i = 0; i < cellCount; i += 1) {
            const cellOffset = pageOffset + readUint16BE(bytes, ptrStart + i * 2);
            const pSize = readVarint(bytes, cellOffset);
            const rowId = readVarint(bytes, pSize.nextOffset);
            const payload = assembleTableLeafPayload(pSize.value, rowId.nextOffset);
            rows.push({ rowid: rowId.value, values: decodeRecord(payload, encodingCode) });
          }
        } else {
          throw new Error(`Unexpected B-tree page type 0x${pageType.toString(16)} on page ${pageNum}`);
        }
      }

      walk(rootPage);
      return rows;
    }

    // Read sqlite_master (always page 1)
    const masterRows = readBTreeTable(1);
    const tables = new Map();
    for (const entry of masterRows) {
      const [type, name, , rootpage, sql] = entry.values;
      if (type === 'table' && typeof name === 'string' && typeof rootpage === 'number' && rootpage > 0) {
        const parsedSchema = parseCreateTableColumns(sql);
        tables.set(name, {
          name,
          rootpage,
          sql: String(sql || ''),
          columns: parsedSchema.columns,
          rowidAliasIndex: parsedSchema.rowidAliasIndex
        });
      }
    }

    function getTableNames() {
      return [...tables.keys()];
    }

    function readTable(tableName) {
      const meta = tables.get(tableName);
      if (!meta) return [];
      const rawRows = readBTreeTable(meta.rootpage);
      return rawRows.map(({ rowid, values }) => {
        const obj = {};
        const count = Math.max(meta.columns.length, values.length);
        for (let i = 0; i < count; i += 1) {
          const colName = meta.columns[i] || `col_${i}`;
          let val = i < values.length ? values[i] : null;
          if (i === meta.rowidAliasIndex && val === null) {
            val = rowid;
          }
          obj[colName] = val;
        }
        return obj;
      });
    }

    return Object.freeze({
      pageSize,
      encodingCode,
      getTableNames,
      readTable
    });
  }

  return Object.freeze({
    isSqliteDatabase,
    parseCreateTableColumns,
    openReadOnly
  });
});
