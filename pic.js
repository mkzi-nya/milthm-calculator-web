/**
 * @fileoverview Chart constant table image generator (`table.html`).
 * Reads chart constants directly from `./js/constant.js` (`constantv3` object format).
 */

const CANVAS_WIDTH = 1000;
const BACKGROUND_PATH = './jpgs/background/1.avif';
const CONSTANT_JS_PATH = './js/constant.js';
const JPGS_FOLDER = './jpgs';

const COVER_W = 129;
const COVER_H = 75;
const H_SPACING = 11;
const V_SPACING = 70;
const COVERS_PER_ROW = 5;
const START_X = 180;
const START_Y = 220;

const SEMI_BLACK = 'rgba(0,0,0,0.6)';
const TITLE_FONT_SIZE = 50;
const LEVEL_FONT_SIZE = 30;
const TITLE_X = 20;
const TITLE_Y = 80;
const LEVEL_TEXT_X = 20;

const DIFFICULTY_COLORS = Object.freeze({
  CL: 'rgba(180,180,180,0.7)',
  CB: 'rgba(155,103,233,0.75)',
  SK: 'rgba(101,132,226,0.75)',
  DZ: 'rgba(147,219,219,0.75)',
  SP: 'rgba(255,255,255,0.6)',
  DEFAULT: 'rgba(255,255,255,0.4)'
});

/**
 * Fetches and parses `./js/constant.js` into a normalized array of chart entries.
 * Supports both current object-valued format (`constantv3`, `category`, `name`)
 * and legacy array-valued format.
 *
 * @returns {Promise<Array<{ level: number, difficulty: string, title: string }>>}
 */
export async function parseConstantJs() {
  const response = await fetch(CONSTANT_JS_PATH);
  if (!response.ok) throw new Error(`加载 constant.js 失败 (HTTP ${response.status})`);
  const content = await response.text();

  const jsonStart = content.indexOf('{');
  const jsonEnd = content.lastIndexOf('}');
  if (jsonStart === -1 || jsonEnd <= jsonStart) {
    throw new Error('未找到 constants 数据内容');
  }

  const rawMap = JSON.parse(content.slice(jsonStart, jsonEnd + 1));
  const result = [];

  for (const entry of Object.values(rawMap)) {
    if (!entry) continue;
    if (Array.isArray(entry) && entry.length >= 3) {
      const level = parseFloat(entry[0]);
      if (Number.isFinite(level)) {
        result.push({ level, difficulty: String(entry[1]), title: String(entry[2]) });
      }
    } else if (typeof entry === 'object') {
      const level = Number(entry.constantv3 ?? entry.constant);
      if (Number.isFinite(level) && level > 0 && entry.name) {
        result.push({
          level,
          difficulty: String(entry.category || 'SP'),
          title: String(entry.name)
        });
      }
    }
  }
  return result;
}

function filterCharts(data, difficulty = 'all', minVal = null, maxVal = null) {
  const targetDiff = String(difficulty || 'all').trim().toUpperCase();
  return data.filter(item => {
    if (targetDiff !== 'ALL' && item.difficulty.toUpperCase() !== targetDiff) return false;
    if (minVal !== null && maxVal !== null) return item.level >= minVal && item.level <= maxVal;
    if (minVal !== null) return Math.abs(item.level - minVal) < 1e-6;
    if (maxVal !== null) return item.level <= maxVal;
    return true;
  });
}

function groupByLevel(data) {
  const sorted = [...data].sort((a, b) => b.level - a.level);
  const grouped = {};
  for (const item of sorted) {
    const key = item.level.toFixed(1);
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  }
  return grouped;
}

function drawTextWithBg(ctx, text, x, y, fontSize) {
  ctx.font = `${fontSize}px sans-serif`;
  const metrics = ctx.measureText(text);
  const padding = 20;
  ctx.fillStyle = SEMI_BLACK;
  ctx.fillRect(x - padding, y - fontSize - padding / 2, metrics.width + padding * 2, fontSize + padding);
  ctx.fillStyle = 'white';
  ctx.fillText(text, x, y);
}

function loadImageSafe(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a PNG data URL of the Milthm chart constant table.
 */
export async function generateTable({ difficulty = 'all', minVal = null, maxVal = null } = {}) {
  const allData = await parseConstantJs();
  const parsedMin = minVal !== '' && minVal != null ? parseFloat(minVal) : null;
  const parsedMax = maxVal !== '' && maxVal != null ? parseFloat(maxVal) : null;

  const filtered = filterCharts(
    allData,
    difficulty,
    Number.isFinite(parsedMin) ? parsedMin : null,
    Number.isFinite(parsedMax) ? parsedMax : null
  );
  const grouped = groupByLevel(filtered);
  const keys = Object.keys(grouped)
    .filter(k => grouped[k].length > 0)
    .sort((a, b) => parseFloat(b) - parseFloat(a));

  if (keys.length === 0) throw new Error('没有符合条件的曲目');

  let totalHeight = START_Y;
  for (const key of keys) {
    const rowsInBlock = Math.ceil(grouped[key].length / COVERS_PER_ROW);
    totalHeight += rowsInBlock * (COVER_H + V_SPACING);
  }
  totalHeight += 200;

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  const bg = await loadImageSafe(BACKGROUND_PATH);
  if (bg) {
    ctx.drawImage(bg, 0, 0, CANVAS_WIDTH, totalHeight);
  } else {
    ctx.fillStyle = '#141414';
    ctx.fillRect(0, 0, CANVAS_WIDTH, totalHeight);
  }

  ctx.fillStyle = SEMI_BLACK;
  ctx.fillRect(0, 15, CANVAS_WIDTH, 85);
  drawTextWithBg(ctx, 'Milthm Chart Constant Table', TITLE_X, TITLE_Y, TITLE_FONT_SIZE);

  let currentY = START_Y;
  for (const key of keys) {
    const titles = grouped[key];
    const levelTextY = currentY + COVER_H / 2 + LEVEL_FONT_SIZE / 2;
    drawTextWithBg(ctx, `► ${key}`, LEVEL_TEXT_X, levelTextY, LEVEL_FONT_SIZE);

    const coverImages = await Promise.all(
      titles.map(song => loadImageSafe(`${JPGS_FOLDER}/${encodeURIComponent(song.title)}.jpg`))
    );

    let rowX = START_X;
    let rowY = currentY;
    titles.forEach((song, idx) => {
      const coverImg = coverImages[idx];
      if (coverImg) {
        ctx.drawImage(coverImg, rowX, rowY, COVER_W, COVER_H);
      } else {
        ctx.fillStyle = '#555';
        ctx.fillRect(rowX, rowY, COVER_W, COVER_H);
      }

      ctx.lineWidth = 3;
      ctx.strokeStyle = DIFFICULTY_COLORS[song.difficulty] || DIFFICULTY_COLORS.DEFAULT;
      ctx.strokeRect(rowX, rowY, COVER_W, COVER_H);

      if ((idx + 1) % COVERS_PER_ROW === 0 && idx + 1 < titles.length) {
        rowX = START_X;
        rowY += COVER_H + V_SPACING;
      } else {
        rowX += COVER_W + H_SPACING;
      }
    });

    currentY = rowY + COVER_H + V_SPACING;
  }

  return canvas.toDataURL('image/png');
}
