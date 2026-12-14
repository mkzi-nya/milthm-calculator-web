/**
 * @fileoverview Ambient animated rain canvas background with adaptive quality,
 * weather presets (`drizzle`, `rain`, `storm`), UI surface masking, and splash effects.
 */
(function () {
  'use strict';

  const PRESETS = Object.freeze([
    {
      id: 'drizzle',
      density: 0.00078,
      cap: 1320,
      fps: 44,
      speed: [780, 1180],
      length: [28, 72],
      width: [0.7, 1.9],
      alpha: [0.22, 0.5],
      wind: [15, 125],
      gust: 68,
      turbulence: 34,
      splashChance: 0.3,
      mist: 0.025,
      tint: ['rgba(9,24,37,.12)', 'rgba(3,12,23,.44)'],
      backgrounds: ['drizzle-environment-v2.webp']
    },
    {
      id: 'rain',
      density: 0.0009,
      cap: 1450,
      fps: 50,
      speed: [1180, 1780],
      length: [48, 118],
      width: [0.55, 2.15],
      alpha: [0.16, 0.5],
      wind: [70, 260],
      gust: 150,
      turbulence: 92,
      splashChance: 0.68,
      mist: 0.09,
      tint: ['rgba(7,18,34,.22)', 'rgba(2,8,19,.55)'],
      backgrounds: ['rain-environment-v2.webp']
    },
    {
      id: 'storm',
      density: 0.0009,
      cap: 1450,
      fps: 52,
      speed: [1180, 1780],
      length: [48, 118],
      width: [0.55, 2.15],
      alpha: [0.16, 0.5],
      wind: [460, 1040],
      gust: 430,
      turbulence: 240,
      splashChance: 0.78,
      mist: 0.12,
      tint: ['rgba(2,10,20,.4)', 'rgba(0,4,10,.74)'],
      backgrounds: ['storm-environment-v2.webp']
    }
  ]);

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function initRainAtmosphere() {
    const canvas = document.querySelector('.rain');
    if (!canvas || !canvas.getContext) return;

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const preset = PRESETS[Math.floor(Math.random() * PRESETS.length)];
    const windBase = randomBetween(preset.wind[0], preset.wind[1]) * (Math.random() < 0.5 ? -1 : 1);
    const background = preset.backgrounds[Math.floor(Math.random() * preset.backgrounds.length)];
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
    const quality = saveData ? 0.52 : lowPower ? 0.7 : 1;

    let currentWind = windBase;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let spawnTravel = 0;
    let drops = [];
    let activeDrops = 0;
    let targetDrops = 0;
    let surfaces = [];
    let surfacesDirty = true;
    let lastFrame = 0;
    let slowFrames = 0;
    let splashCursor = 0;
    let lightning = 0;
    let mistGradient = null;
    let resizeTimer = 0;
    let nextLightning = performance.now() + randomBetween(7000, 16000);
    const splashes = Array.from({ length: 120 }, () => ({ active: false }));

    const bgUrl = new URL(`./assets/rain-backgrounds/${background}`, document.baseURI).href;
    document.body.dataset.rain = preset.id;
    document.body.style.setProperty('--rain-tint-top', preset.tint[0]);
    document.body.style.setProperty('--rain-tint-bottom', preset.tint[1]);
    const applyRainBackground = () => {
      document.body.style.setProperty('--rain-background', `url("${bgUrl}")`);
      const bgEl = document.querySelector('.weather-background');
      if (bgEl) {
        bgEl.style.backgroundImage = `linear-gradient(180deg, ${preset.tint[0]}, ${preset.tint[1]}), url("${bgUrl}")`;
      }
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(applyRainBackground, { timeout: 400 });
    } else {
      setTimeout(applyRainBackground, 80);
    }

    function makeDrop(initial) {
      const depth = Math.random();
      const speed = randomBetween(...preset.speed) * (0.68 + depth * 0.42);
      const y = initial ? randomBetween(-height * 0.2, height) : randomBetween(-height * 0.3, -20);
      let x;
      if (initial) {
        x = randomBetween(-width * 0.08, width * 1.08);
      } else if (currentWind >= 0) {
        x = randomBetween(-spawnTravel, width);
      } else {
        x = randomBetween(0, width + spawnTravel);
      }
      return {
        x,
        y,
        speed,
        depth,
        behindUI: depth < 0.74,
        length: randomBetween(...preset.length) * (0.72 + depth * 0.5),
        windFactor: randomBetween(0.78, 1.24),
        phase: randomBetween(0, Math.PI * 2)
      };
    }

    function resize(initial = false) {
      const oldWidth = width;
      const oldHeight = height;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.4);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const mobileScale = width < 720 ? 0.78 : 1;
      const windEnvelope = Math.abs(windBase) + preset.gust * 1.35 + preset.turbulence;
      spawnTravel = (windEnvelope * (height * 1.3)) / preset.speed[0];
      const corridorScale = 1 + Math.min(2.5, spawnTravel / Math.max(1, width));
      const wanted = Math.round(width * height * preset.density * quality * mobileScale * corridorScale);
      targetDrops = Math.max(48, Math.min(preset.cap, wanted));

      if (initial || drops.length === 0) {
        drops = Array.from({ length: targetDrops }, () => makeDrop(true));
        activeDrops = targetDrops;
      } else {
        if (oldWidth > 0 && Math.abs(width - oldWidth) > 2) {
          const scaleX = width / oldWidth;
          for (let i = 0; i < drops.length; i += 1) drops[i].x *= scaleX;
        }
        if (oldHeight > 0 && Math.abs(height - oldHeight) > oldHeight * 0.25) {
          const scaleY = height / oldHeight;
          for (let i = 0; i < drops.length; i += 1) drops[i].y *= scaleY;
        }
        while (drops.length < targetDrops) drops.push(makeDrop(false));
        activeDrops = Math.min(activeDrops, drops.length);
      }

      mistGradient = ctx.createLinearGradient(0, height * 0.55, 0, height);
      mistGradient.addColorStop(0, 'rgba(195,222,240,0)');
      mistGradient.addColorStop(1, `rgba(176,210,232,${preset.mist})`);
      surfacesDirty = true;
    }

    function scheduleResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => resize(false), 120);
    }

    function scanSurfaces() {
      surfaces = Array.from(document.querySelectorAll('.rccc, .layui-header, .wiki-entry'))
        .filter(el => el.offsetWidth && el.offsetHeight)
        .map(el => {
          const rect = el.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        })
        .filter(rect => rect.bottom > 0 && rect.top < height);
      surfacesDirty = false;
    }

    function addSplash(x, y, energy) {
      const splash = splashes[splashCursor++ % splashes.length];
      splash.active = true;
      splash.x = x;
      splash.y = y;
      splash.life = 1;
      splash.energy = Math.min(1.35, energy);
      splash.seed = Math.random();
    }

    function collisionY(drop, previousTip, nextTip) {
      if (!drop.behindUI) {
        for (let i = 0; i < surfaces.length; i += 1) {
          const surface = surfaces[i];
          if (
            drop.x >= surface.left &&
            drop.x <= surface.right &&
            previousTip < surface.top &&
            nextTip >= surface.top
          ) {
            return surface.top;
          }
        }
      }
      return nextTip >= height ? height : null;
    }

    function drawSplash(splash, dt) {
      if (!splash.active) return;
      splash.life -= dt * 2.8;
      if (splash.life <= 0) {
        splash.active = false;
        return;
      }
      const spread = (1 - splash.life) * (8 + 8 * splash.energy);
      const lift = Math.sin((1 - splash.life) * Math.PI) * (3 + 5 * splash.energy);
      ctx.strokeStyle = `rgba(196,226,255,${splash.life * 0.42})`;
      ctx.lineWidth = 0.7 + splash.energy * 0.45;
      ctx.beginPath();
      ctx.moveTo(splash.x - spread, splash.y - lift * (0.7 + splash.seed));
      ctx.lineTo(splash.x - spread * 0.22, splash.y - lift * 0.15);
      ctx.moveTo(splash.x + spread, splash.y - lift * (1.15 - splash.seed * 0.35));
      ctx.lineTo(splash.x + spread * 0.22, splash.y - lift * 0.15);
      ctx.stroke();
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden || reducedMotion.matches) return;

      const interval = 1000 / Math.max(24, Math.round(preset.fps * quality));
      if (now - lastFrame < interval) return;

      const started = performance.now();
      const dt = Math.min(0.034, (now - lastFrame || interval) / 1000);
      lastFrame = now;

      if (surfacesDirty) scanSurfaces();
      ctx.clearRect(0, 0, width, height);

      const gust = Math.sin(now * 0.0013) * preset.gust + Math.sin(now * 0.0037) * preset.gust * 0.35;
      const wind = windBase + gust;
      currentWind = wind;

      if (preset.mist && mistGradient) {
        ctx.fillStyle = mistGradient;
        ctx.fillRect(0, height * 0.5, width, height * 0.5);
      }

      ctx.lineCap = 'round';
      for (let i = 0; i < activeDrops; i += 1) {
        const drop = drops[i];
        const previousTip = drop.y + drop.length;
        const flutter = Math.sin(now * 0.006 + drop.phase) * preset.turbulence;
        const dropWind = wind * drop.windFactor + flutter;
        drop.x += dropWind * dt * (0.72 + drop.depth * 0.42);
        drop.y += drop.speed * dt;
        const nextTip = drop.y + drop.length;
        const hitY = collisionY(drop, previousTip, nextTip);
        const slant = dropWind * (drop.length / drop.speed);
        const visibleLength = hitY == null ? drop.length : Math.max(1, hitY - drop.y);
        const visibleSlant = slant * (visibleLength / drop.length);

        drop.drawX = drop.x;
        drop.drawY = drop.y;
        drop.drawSlant = visibleSlant;
        drop.drawLength = visibleLength;
        drop.drawLayer = Math.min(3, Math.floor(drop.depth * 4));

        if (hitY != null) {
          if (!drop.behindUI && Math.random() < preset.splashChance) {
            addSplash(drop.x, hitY, drop.depth + 0.25);
          }
          Object.assign(drop, makeDrop(false));
        } else if (drop.y > height + 80) {
          Object.assign(drop, makeDrop(false));
        }
      }

      for (let pass = 0; pass < 2; pass += 1) {
        const isBack = pass === 0;
        const opacityScale = isBack ? 0.58 : 1;
        for (let layer = 0; layer < 4; layer += 1) {
          const depth = (layer + 0.5) / 4;
          const opacity = (preset.alpha[0] + (preset.alpha[1] - preset.alpha[0]) * depth) * opacityScale;
          ctx.strokeStyle = `rgba(168,207,235,${opacity})`;
          ctx.lineWidth = (preset.width[0] + (preset.width[1] - preset.width[0]) * depth) * (isBack ? 0.72 : 1);
          ctx.beginPath();
          for (let i = 0; i < activeDrops; i += 1) {
            const drop = drops[i];
            if (drop.behindUI !== isBack || drop.drawLayer !== layer) continue;
            ctx.moveTo(drop.drawX - drop.drawSlant, drop.drawY);
            ctx.lineTo(drop.drawX, drop.drawY + drop.drawLength);
          }
          ctx.stroke();
        }
        if (isBack) {
          for (let i = 0; i < surfaces.length; i += 1) {
            const surface = surfaces[i];
            const top = Math.max(0, surface.top);
            const bottom = Math.min(height, surface.bottom);
            if (bottom > top) ctx.clearRect(surface.left, top, surface.right - surface.left, bottom - top);
          }
        }
      }

      for (let i = 0; i < splashes.length; i += 1) drawSplash(splashes[i], dt);

      if (preset.id === 'storm' && now > nextLightning) {
        lightning = randomBetween(0.12, 0.24);
        nextLightning = now + randomBetween(8500, 19000);
      }
      if (lightning > 0.004) {
        ctx.fillStyle = `rgba(205,226,255,${lightning})`;
        ctx.fillRect(0, 0, width, height);
        lightning *= 0.74;
      }

      if (activeDrops < targetDrops) {
        activeDrops = Math.min(targetDrops, activeDrops + Math.max(1, Math.ceil(targetDrops * 0.006)));
      } else if (activeDrops > targetDrops) {
        activeDrops = Math.max(targetDrops, activeDrops - Math.max(1, Math.ceil(activeDrops * 0.012)));
      }

      const renderCost = performance.now() - started;
      slowFrames = renderCost > 11 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 24 && activeDrops > 70) {
        targetDrops = Math.max(70, Math.floor(activeDrops * 0.82));
        activeDrops = targetDrops;
        slowFrames = 0;
      }
    }

    addEventListener('resize', scheduleResize, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleResize, { passive: true });
    }
    addEventListener('scroll', () => { surfacesDirty = true; }, { passive: true });
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => { surfacesDirty = true; }).observe(document.body);
    }
    document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); });
    resize(true);
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRainAtmosphere, { once: true });
  } else {
    initRainAtmosphere();
  }
})();
