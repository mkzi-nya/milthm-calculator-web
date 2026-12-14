/**
 * @fileoverview Core Milthm Reality V3 calculation, record normalization,
 * statistics aggregation, and save-JSON extraction utilities.
 *
 * Pure module with zero DOM dependencies so it can be reused across pages
 * and tested directly in Node.js.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.reality = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const B20_SIZE = 20;
  const REALITY_EPSILON = 1e-3;
  const GRADE_TO_LEVEL = Object.freeze({
    R: 0,
    M: 1,
    SS: 2,
    S: 3,
    A: 4,
    B: 5,
    C: 6,
    F: 7
  });

  const PROGRESS_CATEGORIES = Object.freeze(['DZ', 'SK', 'CB', 'CL']);
  const VALID_CARD_CATEGORIES = new Set(['CB', 'CL', 'SP', 'UN', 'SK', 'DZ']);

  const STAR_THRESHOLDS = Object.freeze([
    { minConstant: 240, stars: 114514 },
    { minConstant: 200, stars: 9 },
    { minConstant: 180, stars: 8 },
    { minConstant: 160, stars: 7 },
    { minConstant: 140, stars: 6 },
    { minConstant: 120, stars: 5 },
    { minConstant: 100, stars: 4 },
    { minConstant: 12, stars: 3 },
    { minConstant: 9, stars: 2 },
    { minConstant: 6, stars: 1 }
  ]);

  /**
   * Safely converts a value to a finite number, returning a fallback otherwise.
   * @param {*} value
   * @param {number} [fallback=0]
   * @returns {number}
   */
  function toFiniteNumber(value, fallback = 0) {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
  }

  /**
   * Calculates single-chart Reality using the Milthm Score V3 piecewise formula.
   *
   * @param {number} score - Play score (typically 0 to 1,010,000).
   * @param {number} constant - Chart difficulty constant (constantv3).
   * @returns {number} Non-negative single-chart Reality value.
   */
  function calculateReality(score, constant) {
    if (!Number.isFinite(constant) || constant < REALITY_EPSILON) return 0;
    if (!Number.isFinite(score) || score < 600000) return 0;
    if (score >= 1000000) return constant + 1.5;
    if (score >= 850000) return constant + (score - 850000) / 100000.0;
    if (score >= 700000) {
      return Math.max(
        0,
        constant * (0.5 + (score - 700000) / 300000.0) + (score - 850000) / 100000.0
      );
    }
    return Math.max(0, ((constant - 3) * (score - 600000)) / 200000.0);
  }

  /**
   * Calculates player overall Reality as the Best-20 average of positive single-chart Realities.
   *
   * @param {Array<{ singleRealityRaw: number }>} records
   * @returns {number}
   */
  function calculateBest20Average(records) {
    if (!Array.isArray(records) || records.length === 0) return 0;
    const top20 = records
      .map(item => toFiniteNumber(item?.singleRealityRaw, 0))
      .filter(value => value > 0)
      .sort((a, b) => b - a)
      .slice(0, B20_SIZE);

    const sum = top20.reduce((acc, value) => acc + value, 0);
    return sum / B20_SIZE;
  }

  /**
   * Truncates a Reality value down to `decimals` decimal places without rounding up.
   * @param {number} value
   * @param {number} [decimals=4]
   * @returns {number}
   */
  function truncateDecimal(value, decimals = 4) {
    const factor = Math.pow(10, decimals);
    return Math.floor(toFiniteNumber(value, 0) * factor) / factor;
  }

  /**
   * Inverse of `calculateReality`: finds the minimum integer score needed on a chart
   * with `constant` to reach `targetReality`.
   *
   * @param {number} constant
   * @param {number} targetReality
   * @param {string} [fallback='Unable to deduce points']
   * @returns {number|string}
   */
  function findTargetScore(constant, targetReality, fallback = 'Unable to deduce points') {
    if (!Number.isFinite(constant) || !Number.isFinite(targetReality)) return fallback;
    if (targetReality <= 0) return 600000;
    if (constant < REALITY_EPSILON || targetReality > constant + 1.5 + 1e-9) return fallback;

    if (targetReality >= constant) {
      if (targetReality >= constant + 1.5 - 1e-9) return 1000000;
      return Math.min(1000000, Math.ceil(850000 + (targetReality - constant) * 100000));
    }

    if (targetReality >= Math.max(0, 0.5 * constant - 1.5)) {
      const denominator = constant / 300000 + 1 / 100000;
      const score = (targetReality + (constant * 11) / 6 + 8.5) / denominator;
      return Math.min(Math.ceil(score), 849999);
    }

    if (constant <= 3 + 1e-6) return 600000;
    const score = 600000 + (targetReality * 200000) / (constant - 3);
    return Math.min(Math.ceil(score), 699999);
  }

  /**
   * Computes the target score on a specific chart required to increase the
   * displayed (2-decimal rounded) overall Reality by +0.01.
   *
   * @param {object} item - Normalized song record.
   * @param {number} averageReality - Current unscaled B20 average Reality.
   * @param {number} b20FloorReality - 20th-place singleRealityRaw (or 0 if < 20 records).
   * @param {string} [fallback='Unable to deduce points']
   * @returns {number|string}
   */
  function computeGoalScore(item, averageReality, b20FloorReality, fallback = 'Unable to deduce points') {
    const avg = toFiniteNumber(averageReality, 0);
    const avgHundredths = avg * 100;
    const nextThreshold = Math.ceil(avgHundredths - 0.5) + 0.5;
    const baseline = Math.max(
      toFiniteNumber(item?.singleRealityRaw, 0),
      toFiniteNumber(b20FloorReality, 0)
    );

    const targetReality =
      nextThreshold !== avgHundredths
        ? (nextThreshold - avgHundredths) / 5 + baseline
        : Number.POSITIVE_INFINITY;

    return findTargetScore(toFiniteNumber(item?.constantv3, 0), targetReality, fallback);
  }

  /**
   * Safely parses JSON without throwing.
   * @param {string} text
   * @returns {object|null}
   */
  function tryParseJson(text) {
    if (typeof text !== 'string' || !text.trim()) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  /**
   * Extracts the first valid JSON object substring from raw text.
   * Properly skips braces that appear inside quoted string literals.
   *
   * @param {string} rawText
   * @returns {string|null}
   */
  function extractJsonObject(rawText) {
    if (rawText == null) return null;
    const text = String(rawText);
    const direct = tryParseJson(text);
    if (direct && typeof direct === 'object') return text;

    let searchFrom = 0;
    while (searchFrom < text.length) {
      const start = text.indexOf('{', searchFrom);
      if (start === -1) return null;

      let depth = 0;
      let inString = false;
      let escaped = false;

      for (let i = start; i < text.length; i += 1) {
        const ch = text[i];
        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (ch === '\\') {
            escaped = true;
          } else if (ch === '"') {
            inString = false;
          }
          continue;
        }

        if (ch === '"') {
          inString = true;
        } else if (ch === '{') {
          depth += 1;
        } else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            const candidate = text.slice(start, i + 1);
            if (tryParseJson(candidate)) return candidate;
            break;
          }
        }
      }

      searchFrom = start + 1;
    }

    return null;
  }

  /**
   * Extracts normalized top-level header fields from a parsed PlayerFile JSON object.
   * @param {object} parsed
   * @returns {{ Username: string, Nickname: string, UserID: string, SongRecordsV3: Array<object> }}
   */
  function extractHeaderFields(parsed) {
    const data = parsed && typeof parsed === 'object' ? parsed : {};
    return {
      Username: String(data.Username || data.UserName || ''),
      Nickname: String(data.Nickname || ''),
      UserID: String(data.UserID || ''),
      SongRecordsV3: Array.isArray(data.SongRecordsV3) ? data.SongRecordsV3 : []
    };
  }

  /**
   * Normalizes a single `SongRecordsV3` entry against the chart constants map.
   *
   * @param {object} record
   * @param {Record<string, object>} constantsMap
   * @returns {object|null}
   */
  function processSongRecordV3(record, constantsMap) {
    if (!record || !record.BeatmapID || !constantsMap) return null;
    const constantObj = constantsMap[record.BeatmapID];
    if (!constantObj) return null;

    const { constant, constantv3, category, name, yct } = constantObj;
    const scoreVal = toFiniteNumber(record.BestScore, 0);
    const accVal = toFiniteNumber(record.BestAccuracy, 0);
    const levelVal = toFiniteNumber(record.BestLevel, 0);
    const status = Array.isArray(record.AchievedStatus) ? record.AchievedStatus : [];
    const constV3 = toFiniteNumber(constantv3, toFiniteNumber(constant, 0));
    const singleRealityRaw = calculateReality(scoreVal, constV3);

    return {
      isV3: true,
      beatmapId: String(record.BeatmapID),
      singleRealityRaw,
      singleReality: singleRealityRaw.toFixed(2),
      constant: toFiniteNumber(constant, constV3),
      constantv3: constV3,
      name: String(name || ''),
      category: String(category || ''),
      yct,
      bestScore: scoreVal,
      bestAccuracy: accVal.toFixed(4),
      bestLevel: levelVal,
      achievedStatus: status
    };
  }

  /**
   * Parses raw calculator input text into normalized user info, sorted V3 records,
   * and computed B20 Reality averages.
   *
   * @param {string} rawInput
   * @param {Record<string, object>} constantsMap
   * @returns {object}
   */
  function parseCalculatorData(rawInput, constantsMap) {
    const jsonText = extractJsonObject(rawInput);
    const parsed = tryParseJson(jsonText) || {};
    const { Username, Nickname, UserID, SongRecordsV3 } = extractHeaderFields(parsed);

    const items = SongRecordsV3
      .map(record => processSongRecordV3(record, constantsMap))
      .filter(Boolean)
      .sort((a, b) => {
        if (b.singleRealityRaw !== a.singleRealityRaw) {
          return b.singleRealityRaw - a.singleRealityRaw;
        }
        return b.bestScore - a.bestScore;
      });

    const average = calculateBest20Average(items);
    const averageTruncated = truncateDecimal(average, 4);

    return {
      parsed,
      jsonText: jsonText || JSON.stringify(parsed),
      username: Username,
      nickname: Nickname,
      userID: UserID,
      items,
      average,
      averageTruncated
    };
  }

  /**
   * Checks whether the top-20 records satisfy the V3 badge display condition.
   * @param {Array<object>} items
   * @returns {boolean}
   */
  function isTop20V3Qualified(items) {
    if (!Array.isArray(items) || items.length === 0) return true;
    const top20 = [...items]
      .sort((a, b) => b.singleRealityRaw - a.singleRealityRaw)
      .slice(0, Math.min(B20_SIZE, items.length));

    return top20.every(isRecordV3Styled);
  }

  /**
   * Determines whether an individual record qualifies for V3 visual styling.
   * @param {object} item
   * @returns {boolean}
   */
  function isRecordV3Styled(item) {
    if (!item) return false;
    return Boolean(
      item.isV3 ||
      item.bestLevel <= 1 ||
      item.bestScore >= 1005000 ||
      (Array.isArray(item.achievedStatus) &&
        (item.achievedStatus.includes(2) || item.achievedStatus.includes(5)))
    );
  }

  /**
   * Maps a record to its grade icon filename base, CSS `.icon-N` class, and grade CSS class.
   *
   * @param {object} item
   * @returns {{ iconName: string, iconFile: string, iconCssClass: string|null, gradeClass: string }}
   */
  function getLevelIconInfo(item) {
    if (!item) {
      return { iconName: '-1', iconFile: '-1.png', iconCssClass: null, gradeClass: '' };
    }

    const status = Array.isArray(item.achievedStatus) ? item.achievedStatus : [];
    let rawName;
    if (item.bestLevel === 0) {
      rawName = '0';
    } else if (item.bestLevel === 6 || item.bestLevel === 7) {
      rawName = '6';
    } else if (status.includes(5)) {
      rawName = `${item.bestLevel}0`;
    } else if (status.includes(4)) {
      rawName = `${item.bestLevel}1`;
    } else {
      rawName = `${item.bestLevel}`;
    }

    const numeric = Number(rawName);
    const valid = Number.isFinite(numeric);
    const iconName = valid ? String(numeric) : '-1';
    const iconCssClass = valid ? `icon-${numeric}` : null;

    let gradeClass = '';
    if (iconName === '0' || iconName === '0-1') {
      gradeClass = 'R';
    } else if (iconName.length > 1 && iconName[1] === '0') {
      gradeClass = 'AP';
    } else if (iconName.length > 1 && iconName[1] === '1') {
      gradeClass = 'FC';
    }

    return {
      iconName,
      iconFile: `${iconName}.png`,
      iconCssClass,
      gradeClass
    };
  }

  /**
   * Normalizes a chart difficulty category for MilAerno CSS color bands.
   * @param {string} category
   * @returns {string}
   */
  function normalizeCardCategory(category) {
    if (category === 'Ø') return 'UN';
    return VALID_CARD_CATEGORIES.has(category) ? category : 'SP';
  }

  /**
   * Calculates AP / FC / CL / total progress counters per standard difficulty category.
   *
   * @param {Array<object>} items
   * @param {Record<string, object>} constantsMap
   * @returns {Record<string, { all: number, ap: number, fc: number, cl: number }>}
   */
  function calculateChartProgress(items, constantsMap) {
    const progress = {};
    for (const cat of PROGRESS_CATEGORIES) {
      progress[cat] = { all: 0, ap: 0, fc: 0, cl: 0 };
    }

    if (constantsMap && typeof constantsMap === 'object') {
      for (const entry of Object.values(constantsMap)) {
        if (entry && progress[entry.category]) {
          progress[entry.category].all += 1;
        }
      }
    }

    for (const item of Array.isArray(items) ? items : []) {
      if (!item || !progress[item.category]) continue;
      const bucket = progress[item.category];
      const status = Array.isArray(item.achievedStatus) ? item.achievedStatus : [];

      if (item.bestLevel !== 6 && item.bestLevel !== 7) {
        bucket.cl += 1;
      }
      if (status.includes(5) || item.bestLevel === 0) {
        bucket.ap += 1;
        bucket.fc += 1;
      } else if (status.includes(4)) {
        bucket.fc += 1;
      }
    }

    return progress;
  }

  /**
   * Computes the numeric star tier displayed on the MilAerno avatar badge.
   *
   * @param {Array<object>} items
   * @param {boolean} [aprilFools=false]
   * @returns {number}
   */
  function calculateStarCount(items, aprilFools = false) {
    let maxConstant = -Infinity;
    for (const item of Array.isArray(items) ? items : []) {
      if (!Array.isArray(item?.achievedStatus) || !item.achievedStatus.includes(5)) continue;
      const value = aprilFools ? (item.yct ?? item.constantv3) : item.constantv3;
      if (Number.isFinite(value) && value > maxConstant) {
        maxConstant = value;
      }
    }

    for (const tier of STAR_THRESHOLDS) {
      if (maxConstant >= tier.minConstant) return tier.stars;
    }
    return 0;
  }

  /**
   * Computes legacy text star badges ('☆' / '☆☆' / '☆☆☆') for the classic Canvas sheet.
   * @param {Array<object>} items
   * @returns {string}
   */
  function calculateArchiveStars(items) {
    let maxConstant = -Infinity;
    for (const item of Array.isArray(items) ? items : []) {
      if (Array.isArray(item?.achievedStatus) && item.achievedStatus.includes(5)) {
        const value = toFiniteNumber(item.constant, -Infinity);
        if (value > maxConstant) maxConstant = value;
      }
    }
    if (maxConstant > 12) return '☆☆☆';
    if (maxConstant > 9) return '☆☆';
    if (maxConstant > 6) return '☆';
    return '';
  }

  /**
   * Infers numeric `BestLevel` (0-7) from a `data.db` score row.
   * @param {object} scoreRow
   * @returns {number}
   */
  function inferBestLevelFromRow(scoreRow) {
    const grade = String(scoreRow?.grade || '').toUpperCase();
    if (Object.prototype.hasOwnProperty.call(GRADE_TO_LEVEL, grade)) {
      return GRADE_TO_LEVEL[grade];
    }
    const score = toFiniteNumber(scoreRow?.score, 0);
    if (score >= 1010000) return 0;
    if (score >= 1000000) return 1;
    if (score >= 925000) return 2;
    if (score >= 850000) return 3;
    if (score >= 750000) return 4;
    if (score >= 700000) return 5;
    return 6;
  }

  /**
   * Infers `AchievedStatus` flags from a `data.db` score row.
   * @param {object} scoreRow
   * @returns {number[]}
   */
  function inferAchievedStatusFromRow(scoreRow) {
    const score = toFiniteNumber(scoreRow?.score, 0);
    const great = toFiniteNumber(scoreRow?.score_great_count, 0);
    const good = toFiniteNumber(scoreRow?.score_good_count, 0);
    const bad = toFiniteNumber(scoreRow?.score_bad_count, 0);
    const miss = toFiniteNumber(scoreRow?.score_miss_count, 0);

    const status = [3];
    if (score === 1010000) status.push(2);
    if (score >= 700000) status.push(0);
    else status.push(6);
    if (great + good + bad + miss === 0) status.push(5);
    if (bad + miss === 0) status.push(4);
    return [...new Set(status)].sort((a, b) => a - b);
  }

  /**
   * Enriches raw `data.db` score rows with constant metadata, single-chart Reality,
   * and Panyi 5-axis radar components (`d`, `e`, `f`, `g`, `h`).
   *
   * @param {Array<object>} rawScores
   * @param {Record<string, object>} constantsMap
   * @returns {Array<object>}
   */
  function enrichHistoryScores(rawScores, constantsMap) {
    const enriched = [];
    for (const row of Array.isArray(rawScores) ? rawScores : []) {
      const chartId = row?.chart_id;
      const constantData = chartId && constantsMap ? constantsMap[chartId] : null;
      if (!constantData) continue;

      const score = toFiniteNumber(row.score, 0);
      const constVal = toFiniteNumber(constantData.constantv3, toFiniteNumber(constantData.constant, 0));
      const accPercent = toFiniteNumber(row.score_accuracy, 0) * 100;
      const singleReality = calculateReality(score, constVal);

      const copy = {
        ...row,
        constant: toFiniteNumber(constantData.constant, constVal),
        constantv3: constVal,
        category: constantData.category,
        name: constantData.name,
        singleReality,
        h:
          accPercent < 99 || score < 10000 * accPercent
            ? 0
            : (constVal * 0.1 + 1) * Math.pow((score - 5000 * accPercent - 500000) / 10000, 2)
      };

      const scoreFactor =
        score < 995000 ? 0 : score < 1005000 ? Math.pow((score - 995000) / 10000, 2) : 1;

      if (constantData.ad) copy.d = scoreFactor * constantData.ad;
      if (constantData.ae) copy.e = scoreFactor * constantData.ae;
      if (constantData.af) copy.f = scoreFactor * constantData.af;
      if (constantData.ag) copy.g = scoreFactor * constantData.ag;

      enriched.push(copy);
    }
    return enriched;
  }

  /**
   * Reconstructs the chronological user Reality trend and per-chart best scores from `data.db`.
   *
   * @param {Array<object>} enrichedScores
   * @returns {{ history: Array<{ userreality: number, played_at: * }>, bestItems: Array<object> }}
   */
  function calculateRealityHistory(enrichedScores) {
    const bestByChart = new Map();
    const history = [];
    let lastUserReality = null;

    for (const scoreData of Array.isArray(enrichedScores) ? enrichedScores : []) {
      const { chart_id: chartId, score, played_at: playedAt } = scoreData;
      if (!bestByChart.has(chartId) || bestByChart.get(chartId).score < score) {
        bestByChart.set(chartId, scoreData);
      }

      const b20 = Array.from(bestByChart.values())
        .sort((a, b) => b.singleReality - a.singleReality)
        .slice(0, B20_SIZE);

      const sumReality = b20
        .filter(item => item.singleReality > 0)
        .reduce((sum, item) => sum + item.singleReality, 0);
      const userreality = sumReality / B20_SIZE;

      if (lastUserReality === null || userreality !== lastUserReality) {
        history.push({ userreality, played_at: playedAt });
        lastUserReality = userreality;
      }
    }

    const bestItems = Array.from(bestByChart.values()).map(row => ({
      ...row,
      bestScore: row.score,
      singleRealityRaw: row.singleReality,
      singleReality: row.singleReality.toFixed(2),
      bestAccuracy: row.score_accuracy,
      bestLevel: inferBestLevelFromRow(row),
      achievedStatus: inferAchievedStatusFromRow(row)
    }));

    return { history, bestItems };
  }

  /**
   * Computes Panyi's 5-dimension radar chart metrics `[底力, 手法, 读谱, 多指, 准度]`.
   *
   * @param {Array<object>} items
   * @returns {[number, number, number, number, number]}
   */
  function calculateRadarMetrics(items) {
    const list = Array.isArray(items) ? items : [];
    const metric = (key, multiplier, divisor) => {
      const top7 = list
        .map(item => item?.[key])
        .filter(value => Number.isFinite(value))
        .sort((a, b) => b - a)
        .slice(0, 7);
      const avg = top7.reduce((sum, v) => sum + v, 0) / 7;
      return (multiplier * (avg || 0)) / divisor;
    };

    return [
      metric('d', 1, 1),
      metric('e', 70, 30.5),
      metric('f', 2.5, 1),
      metric('g', 7, 1),
      metric('h', 80.5, 15.38)
    ];
  }

  /**
   * Converts deduplicated `data.db` score rows into a `PlayerFile` JSON object.
   *
   * @param {Array<object>} scores
   * @param {string} username
   * @param {Record<string, object>} constantsMap
   * @returns {{ Username: string, UserID: string, SongRecordsV3: Array<object> }}
   */
  function scoresToPlayerFile(scores, username, constantsMap) {
    const bestScoresMap = new Map();
    for (const scoreData of Array.isArray(scores) ? scores : []) {
      const chartId = scoreData?.chart_id;
      if (!chartId) continue;
      const existing = bestScoresMap.get(chartId);
      if (!existing || toFiniteNumber(existing.score, 0) < toFiniteNumber(scoreData.score, 0)) {
        bestScoresMap.set(chartId, scoreData);
      }
    }

    const songRecordsV3 = [];
    bestScoresMap.forEach((scoreData, chartId) => {
      if (constantsMap && !constantsMap[chartId]) return;
      songRecordsV3.push({
        BeatmapID: String(chartId),
        BestScore: Math.trunc(toFiniteNumber(scoreData.score, 0)),
        BestAccuracy: toFiniteNumber(scoreData.score_accuracy, 0),
        BestLevel: inferBestLevelFromRow(scoreData),
        AchievedStatus: inferAchievedStatusFromRow(scoreData)
      });
    });

    return {
      Username: String(username || 'Unknown Player'),
      UserID: '',
      SongRecordsV3: songRecordsV3
    };
  }

  return Object.freeze({
    B20_SIZE,
    GRADE_TO_LEVEL,
    PROGRESS_CATEGORIES,
    toFiniteNumber,
    calculateReality,
    calculateBest20Average,
    truncateDecimal,
    findTargetScore,
    computeGoalScore,
    tryParseJson,
    extractJsonObject,
    extractHeaderFields,
    processSongRecordV3,
    parseCalculatorData,
    isTop20V3Qualified,
    isRecordV3Styled,
    getLevelIconInfo,
    normalizeCardCategory,
    calculateChartProgress,
    calculateStarCount,
    calculateArchiveStars,
    inferBestLevelFromRow,
    inferAchievedStatusFromRow,
    enrichHistoryScores,
    calculateRealityHistory,
    calculateRadarMetrics,
    scoresToPlayerFile
  });
});
