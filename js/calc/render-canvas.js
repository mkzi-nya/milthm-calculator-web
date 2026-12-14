/**
 * @fileoverview Canvas renderers for:
 * 1. Legacy B20 score sheet (`downloadLegacySheet`)
 * 2. `data.db` Reality trend curve, Panyi 5-axis radar chart, and recent 10 plays (`downloadHistoryChart`)
 */
(function (root, factory) {
  const realityMod =
    typeof module === 'object' && module.exports
      ? require('./reality.js')
      : root.MilthmCalc && root.MilthmCalc.reality;
  const assetsMod =
    typeof module === 'object' && module.exports
      ? require('./assets.js')
      : root.MilthmCalc && root.MilthmCalc.assets;
  const api = factory(realityMod, assetsMod);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MilthmCalc = root.MilthmCalc || {};
  root.MilthmCalc.renderCanvas = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (realityMod, assetsMod) {
  'use strict';

  /**
   * Formats a millisecond duration as a compact negative relative offset (`-3d`, `-5h`, `-12m`).
   * @param {number} diffMs
   * @returns {string}
   */
  function formatTimeDiff(diffMs) {
    const safeDiff = Math.max(0, Number(diffMs) || 0);
    const days = Math.floor(safeDiff / 86400000);
    if (days > 0) return `-${days}d`;
    const hours = Math.floor((safeDiff % 86400000) / 3600000);
    if (hours > 0) return `-${hours}h`;
    const minutes = Math.floor((safeDiff % 3600000) / 60000);
    return `-${minutes}m`;
  }

  /**
   * Draws wrapped text character-by-character within `maxWidth`.
   */
  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    let line = '';
    let currentY = y;
    for (const ch of String(text || '')) {
      const candidate = line + ch;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        line = ch;
        currentY += lineHeight;
      } else {
        line = candidate;
      }
    }
    if (line) ctx.fillText(line, x, currentY);
  }

  /**
   * Exports a Canvas as a PNG download using native `canvas.toBlob` (fast, zero base64 overhead),
   * optionally appending `userdata:<rawData>` bytes.
   *
   * @param {HTMLCanvasElement} canvas
   * @param {string} filename
   * @param {string|null} [embeddedUserData=null]
   * @returns {Promise<void>}
   */
  async function exportCanvasPng(canvas, filename, embeddedUserData = null) {
    const pngBlob = await new Promise((resolve, reject) => {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(
          blob => (blob ? resolve(blob) : reject(new Error('canvas.toBlob returned null'))),
          'image/png'
        );
        return;
      }
      try {
        const imgBase64 = canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
        const imgBin = atob(imgBase64);
        const bytes = new Uint8Array(imgBin.length);
        for (let i = 0; i < imgBin.length; i += 1) bytes[i] = imgBin.charCodeAt(i);
        resolve(new Blob([bytes], { type: 'image/png' }));
      } catch (err) {
        reject(err);
      }
    });

    const parts = [pngBlob];
    if (embeddedUserData) {
      parts.push(new TextEncoder().encode(`userdata:${embeddedUserData}`));
    }
    const blob = new Blob(parts, { type: 'image/png' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = objectUrl;
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  }

  /**
   * Loads the legacy canvas background directly from `./jpgs/background/` (~100 KB AVIF)
   * instead of downloading the 11 MB `images.css`.
   * @param {File|null} customFile
   * @returns {Promise<HTMLImageElement|null>}
   */
  async function loadLegacyBackground(customFile) {
    if (customFile) {
      try {
        const dataUrl = await assetsMod.readFileAsDataUrl(customFile);
        return await assetsMod.loadImageElement(dataUrl);
      } catch (err) {
        console.warn('[MilthmCalc] Custom background failed, falling back to default:', err);
      }
    }

    const pick = Math.floor(Math.random() * 16) + 1;
    try {
      return await assetsMod.loadFirstImageElement([
        `./jpgs/background/${pick}.avif`,
        './jpgs/background/1.avif',
        './jpgs/background/0.jpg'
      ]);
    } catch {
      return null;
    }
  }

  /**
   * Renders and downloads the legacy Canvas B20 score sheet.
   *
   * @param {object} options
   * @returns {Promise<void>}
   */
  async function downloadLegacySheet({
    allItems,
    settings,
    userInfo,
    rawUserData,
    updatedText,
    onProgress
  }) {
    const aprilFools = Boolean(settings.aprilFools);
    const maxItems = Math.max(0, Number(settings.cardCount) || 0);
    const extraItems = settings.includeNonReality
      ? allItems.filter(item => item.constant < 1e-3)
      : [];
    const displayPool = settings.apOnly
      ? allItems.filter(
          item =>
            Array.isArray(item.achievedStatus) &&
            (item.achievedStatus.includes(5) || item.achievedStatus.includes(2))
        )
      : allItems;

    const exportItems = [...displayPool.slice(0, maxItems), ...extraItems];
    const b20FloorReality = allItems?.[19]?.singleRealityRaw ?? 0;

    const canvasHeight = Math.max(2200, 400 + Math.ceil((exportItems.length / 2) * 165));
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');

    const [bgImg, tip] = await Promise.all([
      loadLegacyBackground(settings.customBgFile),
      assetsMod.pickTip(userInfo.averageTruncated, userInfo.username || '玩家', {
        allowHtml: false,
        mode: 'legacy'
      })
    ]);

    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Header banner
    ctx.fillStyle = 'rgba(128, 128, 128, 0.3)';
    ctx.fillRect(0, 50, canvas.width, 200);

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.moveTo(550, 250);
    ctx.lineTo(650, 50);
    ctx.stroke();

    ctx.font = '25px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';

    if (aprilFools) {
      ctx.font = '23px Arial';
      ctx.fillText('☆', 719, 15);
      ctx.fillText('☆☆☆', 696, 35);
      ctx.fillText('☆☆☆☆☆', 673, 55);
      ctx.fillText('☆☆☆☆☆☆☆', 650, 75);
      ctx.font = '25px Arial';
    } else {
      ctx.fillText(realityMod.calculateArchiveStars(allItems), 660, 75);
    }

    ctx.fillText(`Player: ${userInfo.username || ''}  (${userInfo.nickname || ''})`, 660, 100);
    ctx.fillText(`userID: ${userInfo.userID || ''}`, 660, 128);

    if (aprilFools) {
      ctx.fillText(
        `Reality: ${(Math.floor(userInfo.average * 20 * 10000) / 10000).toFixed(4)}    🐉👃👈😨`,
        660,
        160
      );
    } else {
      let realityLine = `Reality: ${userInfo.averageTruncated ?? ''}`;
      if ((userInfo.averageTruncated || 0) >= 13.4) realityLine += '    🐉👃👈😨';
      ctx.fillText(realityLine, 660, 160);
    }

    const now = new Date();
    const dateStr = `${now.toISOString().split('T')[0]} ${now.toTimeString().split(' ')[0]}`;
    ctx.fillText(`Date: ${dateStr}`, 660, 190);

    if (tip) {
      ctx.font = '20px Arial';
      ctx.fillStyle = '#ffffff';
      drawWrappedText(ctx, tip, 660, 220, 500, 24);
    }

    // Left title & mirror URLs
    ctx.fillStyle = '#ffffff';
    ctx.font = '50px Arial';
    ctx.fillText('Milthm-calculator', 100, 95);
    ctx.font = '24px Arial';
    ctx.fillText('https://mkzi-nya.github.io/milthm-calculator-web/', 100, 140);
    ctx.font = '20px Arial';
    ctx.fillText(updatedText || '', 100, 222);

    if (typeof onProgress === 'function') onProgress('正在加载图片...');

    // Preload unique covers & grade icons directly from ./jpgs/ (bounded concurrency)
    const imgPairs = await assetsMod.mapWithConcurrency(exportItems, 8, async item => {
      let coverImg = null;
      try {
        coverImg = await assetsMod.loadFirstImageElement(assetsMod.songNameToCoverUrls(item.name));
      } catch (err) {
        console.warn('[MilthmCalc] Failed to load cover:', item.name, err);
      }

      const { iconName } = realityMod.getLevelIconInfo(item);
      let iconImg = null;
      if (iconName && iconName !== '-1') {
        try {
          iconImg = await assetsMod.loadFirstImageElement(assetsMod.iconNameToUrls(iconName));
        } catch {
          iconImg = null;
        }
      }

      if (typeof onProgress === 'function') {
        onProgress(`正在加载图片 For ${item.name || ''}`);
      }
      return [coverImg, iconImg];
    });

    if (typeof onProgress === 'function') onProgress('完成');

    // Draw cards
    const cardW = 442;
    const cardH = 130;
    const imgW = 185;
    const imgH = 104;
    const iconSize = 91;
    const x0 = 110;
    const y0 = 350;
    const colStep = 520;
    const rowStep = 162.5;

    exportItems.forEach((item, i) => {
      const x = x0 + (i % 2) * colStep;
      const y = y0 + Math.floor(i / 2) * rowStep - (i % 2 ? 0 : 50);

      ctx.fillStyle = realityMod.isRecordV3Styled(item)
        ? 'rgba(128,128,128,.5)'
        : 'rgba(128,128,128,.2)';
      ctx.fillRect(x, y, cardW, cardH);

      ctx.font = '17px Arial';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle = i < 20 ? '#FAFAFA' : '#C9C9C9';
      ctx.fillText(`#${i + 1}`, x + cardW - 10, y + 7);

      const scoreStr = String(item.bestScore ?? 0).padStart(7, '0');
      const status = Array.isArray(item.achievedStatus) ? item.achievedStatus : [];
      let scoreColor = '#FFFFFF';
      if (status.includes(5)) {
        const grad = ctx.createLinearGradient(x, y + 52, x, y + 91);
        grad.addColorStop(0, '#99C5FB');
        grad.addColorStop(1, '#D8C3FA');
        scoreColor = grad;
      } else if (status.includes(4)) {
        scoreColor = '#90CAEF';
      }

      ctx.font = '39px Arial';
      ctx.textAlign = 'left';
      ctx.fillStyle = scoreColor;
      ctx.fillText(scoreStr, x + 208, y + 52);

      let fontSize = 25;
      ctx.font = `${fontSize}px Arial`;
      while (ctx.measureText(item.name || '').width > 200 && fontSize > 10) {
        fontSize -= 1;
        ctx.font = `${fontSize}px Arial`;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(item.name || '', x + 212, y + 23);

      ctx.font = '20px Arial';
      const acc = `${((Number(item.bestAccuracy) || 0) * 100).toFixed(2)}%`;
      if (aprilFools) {
        ctx.fillText(
          `${item.category} ${item.yct || item.constantv3} > ${((item.singleRealityRaw ?? 0) * 20).toFixed(1)}   ${acc}`,
          x + 208,
          y + 98
        );
      } else {
        ctx.fillText(
          `${item.category} ${Number(item.constantv3).toFixed(1)} > ${item.singleReality ?? '0.00'}   ${acc}`,
          x + 208,
          y + 98
        );
      }

      ctx.font = '13px Arial';
      const goalScore = realityMod.computeGoalScore(item, userInfo.average, b20FloorReality);
      ctx.fillText(`>>${goalScore}`, x + 212, y + 86);

      const [coverImg, iconImg] = imgPairs[i] || [];
      if (coverImg) ctx.drawImage(coverImg, x + 13, y + 13, imgW, imgH);
      if (iconImg) ctx.drawImage(iconImg, x + 351, y + 26, iconSize, iconSize);
    });

    const timestamp = now.toISOString().replace(/[:\-T]/g, '_').split('.')[0];
    await exportCanvasPng(canvas, `output_${timestamp}.png`, rawUserData);
  }

  /**
   * Draws Panyi's 5-dimension radar chart on a Canvas 2D context.
   */
  function drawRadarChart(ctx, data, x, y, width, height) {
    const labels = ['底力', '手法', '读谱', '多指', '准度'];
    const maxDataValue = Math.max(0.5, ...data.map(v => (Number.isFinite(v) ? v : 0)));
    const maxVal = Math.ceil(maxDataValue * 2) / 2;
    const numScales = 8;
    const scaleStep = maxVal / (numScales - 1);
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const radius = Math.min(width, height) / 2;

    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 1;
    for (let i = 0; i < numScales; i += 1) {
      const scaleRadius = (i / (numScales - 1)) * radius;
      ctx.beginPath();
      for (let j = 0; j < labels.length; j += 1) {
        const angle = ((Math.PI * 2) / labels.length) * j - Math.PI / 2;
        const px = centerX + scaleRadius * Math.cos(angle);
        const py = centerY + scaleRadius * Math.sin(angle);
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    ctx.fillStyle = 'white';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    for (let i = 0; i < numScales; i += 1) {
      const scaleRadius = (i / (numScales - 1)) * radius;
      ctx.fillText((i * scaleStep).toFixed(1), centerX, centerY - scaleRadius);
    }

    ctx.beginPath();
    ctx.fillStyle = 'rgba(210, 244, 255, 0.5)';
    data.forEach((value, idx) => {
      const angle = ((Math.PI * 2) / data.length) * idx - Math.PI / 2;
      const scaledRadius = (Math.max(0, value) / maxVal) * radius;
      const px = centerX + scaledRadius * Math.cos(angle);
      const py = centerY + scaledRadius * Math.sin(angle);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'white';
    ctx.font = '16px Arial';
    labels.forEach((label, idx) => {
      const angle = ((Math.PI * 2) / labels.length) * idx - Math.PI / 2;
      const px = centerX + (radius + 20) * Math.cos(angle);
      const py = centerY + (radius + 20) * Math.sin(angle);
      ctx.fillText(`${label}: ${(data[idx] || 0).toFixed(2)}`, px, py);
    });
  }

  /**
   * Draws up to 10 recent play cards from `data.db` on the history chart canvas.
   */
  async function drawRecentPlayCards(ctx, items, xOffset, yOffset) {
    const cardWidth = 340;
    const cardHeight = 100;
    const imgWidth = 110;
    const imgHeight = 70;
    const columnSpacing = 360;
    const rowSpacing = 110;

    await Promise.all(
      items.map(async (item, i) => {
        const x = xOffset + (i % 2) * columnSpacing;
        const y = yOffset + Math.floor(i / 2) * rowSpacing;

        ctx.fillStyle = 'rgba(104, 118, 122, 0.4)';
        ctx.fillRect(x, y, cardWidth, cardHeight);

        ctx.font = '13px Arial';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = i < 10 ? '#FAFAFA' : '#C9C9C9';
        ctx.fillText(`#${i + 1}`, x + cardWidth - 10, y + 5);

        const strScore = String(item.score ?? 0).padStart(7, '0');
        const great = Number(item.score_great_count || 0);
        const good = Number(item.score_good_count || 0);
        const bad = Number(item.score_bad_count || 0);
        const miss = Number(item.score_miss_count || 0);
        const perfect = Number(item.score_perfect_count || 0);
        const exact = Number(item.score_exact_count || 0);

        let scoreColor = '#FFFFFF';
        if (great + good + bad + miss === 0) {
          const gradient = ctx.createLinearGradient(x, y + 40, x, y + 70);
          gradient.addColorStop(0, '#99C5FB');
          gradient.addColorStop(1, '#D8C3FA');
          scoreColor = gradient;
        } else if (bad + miss === 0) {
          scoreColor = '#90CAEF';
        }

        ctx.font = '28px Arial';
        ctx.textAlign = 'left';
        ctx.fillStyle = scoreColor;
        ctx.fillText(strScore, x + 128, y + 42);

        ctx.font = '15px Arial';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`P:${perfect + exact}(+${exact})`, x + 240, y + 48);
        ctx.fillText(`G:${good}  L:${bad}/${miss}`, x + 240, y + 68);

        let fontSize = 19;
        ctx.font = `${fontSize}px Arial`;
        while (ctx.measureText(item.name || '').width > 200 && fontSize > 10) {
          fontSize -= 1;
          ctx.font = `${fontSize}px Arial`;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(item.name || '', x + 130, y + 18);

        ctx.font = '15px Arial';
        ctx.fillText(
          `${item.category} ${Number(item.constantv3 ?? item.constant).toFixed(1)} > ${Number(item.singleReality || 0).toFixed(2)}`,
          x + 130,
          y + 75
        );

        try {
          const img = await assetsMod.loadFirstImageElement(assetsMod.songNameToCoverUrls(item.name));
          ctx.drawImage(img, x + 10, y + 13, imgWidth, imgHeight);
        } catch (err) {
          console.warn('[MilthmCalc] Failed to load recent play cover:', item.name, err);
        }
      })
    );
  }

  /**
   * Renders and downloads the `data.db` Reality trend + Radar + Recent Plays chart.
   *
   * @param {Array<{ userreality: number, played_at: * }>} userRealityHistory
   * @param {Array<object>} enrichedScores
   * @param {Array<object>} bestItems
   * @returns {Promise<void>}
   */
  async function downloadHistoryChart(userRealityHistory, enrichedScores, bestItems) {
    if (!Array.isArray(userRealityHistory) || userRealityHistory.length === 0) {
      throw new Error('No Reality history points available.');
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 2000;
    canvas.height = 1500;

    try {
      const bgImage = await assetsMod.loadFirstImageElement([
        './jpgs/background/1.avif',
        './jpgs/background/0.jpg'
      ]);
      ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
    } catch {
      ctx.fillStyle = '#111622';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const chartX = 1050;
    const chartY = 50;
    const chartWidth = 900;
    const chartHeight = 500;

    const times = userRealityHistory.map(d => {
      const t = new Date(d.played_at).getTime();
      return Number.isFinite(t) ? t : 0;
    });
    const realities = userRealityHistory.map(d => Number(d.userreality) || 0);
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);
    const minReality = Math.min(...realities);
    const maxReality = Math.max(...realities);
    const timeSpan = maxTime - minTime || 1;
    const realitySpan = maxReality - minReality || 1;

    const scaleX = time => chartX + ((time - minTime) / timeSpan) * chartWidth;
    const scaleY = value => chartY + chartHeight - ((value - minReality) / realitySpan) * chartHeight;

    // Grid lines
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i += 1) {
      const y = chartY + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(chartX, y);
      ctx.lineTo(chartX + chartWidth, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 6; i += 1) {
      const x = chartX + (chartWidth / 6) * i;
      ctx.beginPath();
      ctx.moveTo(x, chartY);
      ctx.lineTo(x, chartY + chartHeight);
      ctx.stroke();
    }

    // Area fill
    ctx.fillStyle = 'rgba(206, 238, 249, 0.5)';
    ctx.beginPath();
    ctx.moveTo(scaleX(times[0]), scaleY(realities[0]));
    userRealityHistory.forEach((_, i) => {
      ctx.lineTo(scaleX(times[i]), scaleY(realities[i]));
    });
    ctx.lineTo(scaleX(times[times.length - 1]), chartY + chartHeight);
    ctx.lineTo(scaleX(times[0]), chartY + chartHeight);
    ctx.closePath();
    ctx.fill();

    // Curve stroke
    ctx.strokeStyle = 'rgba(200, 237, 249, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    userRealityHistory.forEach((_, i) => {
      const x = scaleX(times[i]);
      const y = scaleY(realities[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Axis labels
    const nowMs = Date.now();
    const totalTime = Math.max(0, nowMs - minTime);
    const interval = totalTime / 5;
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    for (let i = 0; i < 5; i += 1) {
      const x = chartX + (i * chartWidth) / 5;
      const label = formatTimeDiff(nowMs - (minTime + i * interval));
      ctx.fillText(label, x, chartY + chartHeight + 30);
    }
    ctx.fillText('now', chartX + chartWidth, chartY + chartHeight + 30);

    ctx.textAlign = 'right';
    for (let i = 0; i < 5; i += 1) {
      const value = minReality + (maxReality - minReality) * (i / 4);
      ctx.fillText(value.toFixed(2), chartX - 10, scaleY(value));
    }

    ctx.textAlign = 'center';
    ctx.fillText('User Reality 变化趋势', chartX + chartWidth / 2, chartY - 10);
    ctx.fillText('(由Panyi提供计算方式)', 1850, 1380);
    ctx.font = '40px Arial';
    ctx.fillText('最近游玩', 400, 110);

    const radarData = realityMod.calculateRadarMetrics(bestItems);
    drawRadarChart(ctx, radarData, 1150, 680, 700, 700);

    await drawRecentPlayCards(ctx, enrichedScores.slice(-10).reverse(), 50, 150);
    await exportCanvasPng(canvas, 'user_reality_chart.png', null);
  }

  return Object.freeze({
    formatTimeDiff,
    drawRadarChart,
    exportCanvasPng,
    downloadLegacySheet,
    downloadHistoryChart
  });
});
