/** Legacy Canvas score sheet. */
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

  return Object.freeze({ exportCanvasPng, downloadLegacySheet });
});
