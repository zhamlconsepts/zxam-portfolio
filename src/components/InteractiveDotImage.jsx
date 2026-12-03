import React, { useEffect, useRef, useState } from 'react';
import { playClickSound, playHoverSound } from '../utils/audio';

const TAU = Math.PI * 2;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * InteractiveDotImage
 * - Preserves 100% of the photo's original background & full-color sharpness
 * - On hover / cursor movement: shatters pixels around the cursor into real-color
 *   + #e60000 dots that scatter outward ("borganda yoyilib ketsin")
 * - When the cursor moves away: all scattered dots spring smoothly back and fuse
 *   into the crisp original photo ("sichqoncha uzoqlashganda yana yigilishsin")
 * - Zero idle CPU: RAF pauses automatically once dots settle back home
 */
const InteractiveDotImage = ({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[3/4]',
  badgeText = 'ZXAM // DOT FIELD',
  hoverBadgeText = 'DOTS // SCATTERING',
  objectPosition = 'center center',
  ready = true,
  dotsOnly = false,
}) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isTouchDevice] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches
  );

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!ready || !container || !canvas || !src) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let destroyed = false;
    let imgLoaded = false;
    const img = new Image();
    img.decoding = 'async';

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;

    // Sampled real-color dot grid covering the entire image + background
    let particles = [];
    let bucketColors = [];
    let bucketArrays = [];
    let cellSizePx = 6;

    // Offscreen cover-fitted image cache so per-frame drawImage is 1 blit
    const baseCanvas = document.createElement('canvas');
    const baseCtx = baseCanvas.getContext('2d');

    const pointer = { x: -9999, y: -9999, prevX: -9999, prevY: -9999, active: false };
    const shockwaves = [];
    let rafId = 0;
    let isRunning = false;
    let assembled = false;

    const buildParticles = () => {
      if (!imgLoaded || cssW < 20 || cssH < 20) return;

      dpr = isMobile ? Math.min(window.devicePixelRatio || 1, 1.35) : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);

      baseCanvas.width = Math.round(cssW);
      baseCanvas.height = Math.round(cssH);

      // Compute object-cover crop rect matching CSS objectPosition
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = cssW / cssH;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) * 0.5;
      } else {
        sh = img.naturalWidth / boxAspect;
        const posY = objectPosition.includes('top') ? 0.15 : objectPosition.includes('bottom') ? 0.85 : 0.5;
        sy = (img.naturalHeight - sh) * posY;
      }

      baseCtx.clearRect(0, 0, baseCanvas.width, baseCanvas.height);
      baseCtx.drawImage(img, sx, sy, sw, sh, 0, 0, baseCanvas.width, baseCanvas.height);

      // Sample ~7,500 (desktop) or ~2,300 (mobile) full-background dots
      const targetCols = dotsOnly ? (isMobile ? 70 : 106) : (isMobile ? 42 : 88);
      const step = Math.max(3, Math.floor(baseCanvas.width / targetCols));
      cellSizePx = step;

      const imgData = baseCtx.getImageData(0, 0, baseCanvas.width, baseCanvas.height).data;
      const bMap = new Map();
      bucketColors = [];
      particles = [];

      for (let y = Math.floor(step / 2); y < baseCanvas.height; y += step) {
        for (let x = Math.floor(step / 2); x < baseCanvas.width; x += step) {
          const p = (y * baseCanvas.width + x) * 4;
          const r = imgData[p];
          const g = imgData[p + 1];
          const b = imgData[p + 2];

          const qr = Math.min(255, Math.round(r / 32) * 32);
          const qg = Math.min(255, Math.round(g / 32) * 32);
          const qb = Math.min(255, Math.round(b / 32) * 32);
          const tone = Math.round((0.2126 * r + 0.7152 * g + 0.0722 * b) / 12) * 12;
          const key = dotsOnly ? tone : (qr << 16) | (qg << 8) | qb;
          let bIdx = bMap.get(key);
          if (bIdx === undefined) {
            bIdx = bucketColors.length;
            bucketColors.push(dotsOnly ? [tone, tone, Math.min(255, tone + 2)] : [qr, qg, qb]);
            bMap.set(key, bIdx);
          }

          const angle = particles.length * 2.39996323;
          particles.push({
            hx: x,
            hy: y,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
            heat: 0,
            bucketIdx: bIdx,
            phase: (particles.length * 0.41) % TAU,
            randAngle: angle,
          });
        }
      }
      bucketArrays = bucketColors.map(() => []);
      if (dotsOnly) {
        baseCtx.clearRect(0, 0, baseCanvas.width, baseCanvas.height);
        for (const dot of particles) {
          baseCtx.fillStyle = 'rgb(' + bucketColors[dot.bucketIdx].join(',') + ')';
          baseCtx.beginPath();
          baseCtx.arc(dot.hx, dot.hy, step * 0.45, 0, TAU);
          baseCtx.fill();
          if (!assembled && !reducedMotion) {
            dot.ox = Math.cos(dot.randAngle) * cssW * 0.52;
            dot.oy = Math.sin(dot.randAngle) * cssH * 0.45;
          }
        }
        if (!assembled && !reducedMotion) startLoop();
        assembled = true;
      }
      drawStaticFrame();
    };

    const drawStaticFrame = () => {
      if (!imgLoaded) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.drawImage(baseCanvas, 0, 0, cssW, cssH);
    };

    const startLoop = () => {
      if (isRunning || destroyed || !imgLoaded || reducedMotion) return;
      isRunning = true;
      rafId = requestAnimationFrame(tick);
    };

    const tick = (now) => {
      if (destroyed) return;
      if (!imgLoaded) {
        rafId = requestAnimationFrame(tick);
        return;
      }



      const repelRadius = isMobile ? 76 : 118;
      const repelRadiusSq = repelRadius * repelRadius;
      const punchRadius = isMobile ? 54 : 84;
      const redBucket = [];

      for (let b = 0; b < bucketArrays.length; b++) bucketArrays[b].length = 0;

      // Cursor movement speed amplifies scatter distance
      const moveVx = pointer.active && pointer.prevX > -5000 ? clamp(pointer.x - pointer.prevX, -35, 35) : 0;
      const moveVy = pointer.active && pointer.prevY > -5000 ? clamp(pointer.y - pointer.prevY, -35, 35) : 0;
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;

      while (shockwaves.length && now - shockwaves[0].start > 900) {
        shockwaves.shift();
      }

      let anyActive = pointer.active || shockwaves.length > 0;
      const holeDots = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // 1. Repel & scatter outward when cursor is near
        if (pointer.active && !reducedMotion) {
          const dx = p.hx + p.ox - pointer.x;
          const dy = p.hy + p.oy - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < repelRadiusSq) {
            const dist = Math.max(1, Math.sqrt(dSq));
            const falloff = 1 - dist / repelRadius;
            const burst = falloff * falloff;
            // Radial outward burst + slight tangential swirl + cursor velocity carry
            const nx = dx / dist;
            const ny = dy / dist;
            const tx = -ny * Math.sin(p.randAngle) * 0.45;
            const ty = nx * Math.cos(p.randAngle) * 0.45;
            p.vx += (nx + tx) * burst * 9.5 + moveVx * burst * 0.35;
            p.vy += (ny + ty) * burst * 9.5 + moveVy * burst * 0.35;
            p.heat = Math.min(1, p.heat + burst * 0.55);
          }
        }

        // 2. Click shockwave
        for (let s = 0; s < shockwaves.length; s++) {
          const sw = shockwaves[s];
          const age = (now - sw.start) / 1000;
          const waveR = age * 420;
          const dx = p.hx - sw.x;
          const dy = p.hy - sw.y;
          const dist = Math.hypot(dx, dy);
          const ringDiff = Math.abs(dist - waveR);
          if (ringDiff < 42 && dist > 1) {
            const strength = (1 - ringDiff / 42) * (1 - age);
            p.vx += (dx / dist) * strength * 15;
            p.vy += (dy / dist) * strength * 15;
            p.heat = Math.min(1, p.heat + strength);
          }
        }

        // 3. Spring smoothly back home when cursor moves away
        const springK = pointer.active ? 0.085 : 0.135;
        const damping = pointer.active ? 0.84 : 0.79;
        p.vx += -p.ox * springK;
        p.vy += -p.oy * springK;
        p.vx *= damping;
        p.vy *= damping;
        p.ox += p.vx;
        p.oy += p.vy;
        p.heat *= 0.92;

        const dispSq = p.ox * p.ox + p.oy * p.oy;
        const displaced = dispSq > 0.35 || p.heat > 0.04;
        if (dotsOnly || displaced) {
          if (displaced) anyActive = true;
          const px = p.hx + p.ox;
          const py = p.hy + p.oy;
          const disp = Math.sqrt(dispSq);
          const r = dotsOnly ? cellSizePx * 0.45 : clamp(cellSizePx * 0.52 + Math.min(2.2, disp * 0.03) + p.heat * 1.1, 1.3, 4.4);

          // Punch home cell from underlying crisp photo so scattered dots visibly leave behind dark void
          if (!dotsOnly && disp > 2.2) {
            holeDots.push(p.hx, p.hy, cellSizePx * 0.88);
          }

          if (p.heat > 0.32 && (i % 4 === 0)) {
            redBucket.push(px, py, r);
          } else {
            bucketArrays[p.bucketIdx].push(px, py, r);
          }
        }
      }

      // Render: 1) crisp full-bg photo -> 2) carve scattered cells -> 3) draw flying dots!
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.globalCompositeOperation = 'source-over';
      if (!dotsOnly) ctx.drawImage(baseCanvas, 0, 0, cssW, cssH);

      if (!dotsOnly && (pointer.active || holeDots.length > 0)) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';

        // Soft void directly under cursor so scatter looks dramatic
        if (pointer.active && !reducedMotion) {
          const grad = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, punchRadius);
          grad.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
          grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.7)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, punchRadius, 0, TAU);
          ctx.fill();
        }

        // Carve out cells whose dots are still flying back
        if (holeDots.length) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
          ctx.beginPath();
          for (let i = 0; i < holeDots.length; i += 3) {
            const x = holeDots[i], y = holeDots[i + 1], r = holeDots[i + 2];
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, TAU);
          }
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw all displaced real-color dots
      ctx.globalCompositeOperation = 'source-over';
      for (let b = 0; b < bucketArrays.length; b++) {
        const arr = bucketArrays[b];
        if (!arr.length) continue;
        const [cr, cg, cb] = bucketColors[b];
        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 3) {
          const x = arr[i], y = arr[i + 1], r = arr[i + 2];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }

      // Draw laser-red energy sparks (fast concentric glow on mobile, zero slow shadowBlur)
      if (redBucket.length) {
        ctx.fillStyle = 'rgba(230, 0, 0, 0.3)';
        ctx.beginPath();
        for (let i = 0; i < redBucket.length; i += 3) {
          const x = redBucket[i], y = redBucket[i + 1], r = redBucket[i + 2] * 1.85;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();

        ctx.fillStyle = '#e60000';
        ctx.beginPath();
        for (let i = 0; i < redBucket.length; i += 3) {
          const x = redBucket[i], y = redBucket[i + 1], r = redBucket[i + 2];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }

      if (anyActive) {
        rafId = requestAnimationFrame(tick);
      } else {
        isRunning = false;
        drawStaticFrame();
      }
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      cssW = Math.max(120, rect.width);
      cssH = Math.max(120, rect.height);
      if (imgLoaded) buildParticles();
    };

    let startedLoad = false;
    const loadImage = () => {
      if (startedLoad || destroyed) return;
      startedLoad = true;
      img.onload = () => {
        if (destroyed) return;
        imgLoaded = true;
        resize();
      };
      img.src = src;
    };

    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            loadImage();
            io?.disconnect();
          }
        },
        { rootMargin: dotsOnly ? '0px' : '450px 0px' }
      );
      io.observe(container);
    } else {
      loadImage();
    }

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      startLoop();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.prevX = -9999;
      pointer.prevY = -9999;
      startLoop();
    };

    const onPointerDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (e.pointerType === 'touch') {
        setIsHovered(true);
        pointer.x = px;
        pointer.y = py;
        pointer.active = true;
      }
      shockwaves.push({
        x: px,
        y: py,
        start: performance.now(),
      });
      if (shockwaves.length > 4) shockwaves.shift();
      startLoop();
    };

    const onPointerUpOrCancel = (e) => {
      if (e.pointerType === 'touch') {
        pointer.active = false;
        pointer.prevX = -9999;
        pointer.prevY = -9999;
        window.setTimeout(() => setIsHovered(false), 650);
        startLoop();
      }
    };

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerup', onPointerUpOrCancel);
    container.addEventListener('pointercancel', onPointerUpOrCancel);

    // A finger scrolling past a photo sweeps the same particle field as a mouse.
    let releaseTimer = 0;
    function scrollHover() {
      if (!imgLoaded) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = bounds.width * 0.5;
      pointer.y = clamp(window.innerHeight * 0.52 - bounds.top, 0, bounds.height);
      pointer.active = true;
      setIsHovered(true);
      startLoop();
      clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(() => {
        pointer.active = false;
        setIsHovered(false);
        startLoop();
      }, 140);
    }
    const touchVisibility = isTouchDevice && !reducedMotion && window.IntersectionObserver
      ? new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) window.addEventListener('scroll', scrollHover, { passive: true });
          else window.removeEventListener('scroll', scrollHover);
        }, { rootMargin: '-25% 0px -25% 0px' })
      : null;
    touchVisibility?.observe(container);

    return () => {
      clearTimeout(releaseTimer);
      touchVisibility?.disconnect();
      window.removeEventListener('scroll', scrollHover);
      destroyed = true;
      cancelAnimationFrame(rafId);
      io?.disconnect();
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerup', onPointerUpOrCancel);
      container.removeEventListener('pointercancel', onPointerUpOrCancel);
    };
  }, [src, objectPosition, ready, dotsOnly, isTouchDevice]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        setIsHovered(true);
        playHoverSound();
      }}
      onMouseLeave={() => setIsHovered(false)}
      onClick={playClickSound}
      className={`relative overflow-hidden bg-[#08080a] border border-white/15 group-hover:border-[#e60000]/50 transition-colors duration-300 select-none pointer-events-auto cursor-crosshair touch-pan-y ${aspectClass} ${className}`}
      role="img"
      aria-label={alt}
      title={isTouchDevice ? 'Bosing — nuqtalar yoyilib qayta yig‘iladi' : 'Sichqonchani olib boring — nuqtalar yoyiladi, uzoqlashganda qayta yig‘iladi'}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />

      {/* Subtle corner scanline border glow */}
      <div className="pointer-events-none absolute inset-0 border border-white/5 group-hover:border-[#e60000]/35 transition-colors duration-300" />

      {/* Minimal Status Telemetry Pill */}
      <div
        className={`absolute top-2.5 right-2.5 z-10 font-mono text-[9px] sm:text-[10px] tracking-widest uppercase bg-black/80 backdrop-blur-md px-2.5 py-1 border rounded pointer-events-none transition-all duration-300 flex items-center gap-1.5 ${
          isHovered
            ? 'border-[#e60000] text-[#e60000] shadow-[0_0_15px_rgba(230,0,0,0.35)]'
            : 'border-white/15 text-zinc-300'
        }`}
      >
        <span
          className={`inline-block w-1.5 h-1.5 rounded-full transition-colors ${
            isHovered ? 'bg-[#e60000] animate-ping' : 'bg-white'
          }`}
        />
        <span>{isHovered ? hoverBadgeText : badgeText}</span>
      </div>
    </div>
  );
};

export default InteractiveDotImage;
