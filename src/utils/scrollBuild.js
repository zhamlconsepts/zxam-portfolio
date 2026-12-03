import './scrollBuild.css';

const BUILD_SELECTORS = [
  '.hero-badge-entry',
  '.hero-title-entry',
  '.hero-typewriter-entry',
  '.hero-bio-entry',
  '.hero-tech-entry',
  '.hero-actions-entry',
  '.hero-links-entry',
  '.hero-portrait-entry',
  '.stagger-reveal',
  '.stagger-text',
  '[data-build]',
].join(',');

// Specialized pool: half are I-beam text-writing cursors, half are layout/align pointer cursors
const AGENT_POOL = [
  { role: 'TYPE', kind: 'type', action: 'TYPING' },
  { role: 'UI', kind: 'align', action: 'ALIGNING' },
  { role: 'COPY', kind: 'type', action: 'WRITING' },
  { role: 'GRID', kind: 'align', action: 'LAYOUT' },
  { role: 'CODE', kind: 'type', action: 'CODING' },
  { role: 'MEDIA', kind: 'align', action: 'DOTS' },
  { role: 'DOM', kind: 'type', action: 'TEXT' },
  { role: 'CSS', kind: 'align', action: 'STYLING' },
  { role: 'COPY', kind: 'type', action: 'EDITING' },
  { role: 'ALIGN', kind: 'align', action: 'SNAPPING' },
  { role: 'CODE', kind: 'type', action: 'SYNTAX' },
  { role: 'DOTS', kind: 'align', action: 'RENDER' },
];

function classifyElement(element) {
  const custom = element.getAttribute('data-build');
  if (custom === 'media' || element.matches('.hero-portrait-entry') || element.querySelector('canvas, img')) {
    return { kind: 'align', preferredRole: 'MEDIA' };
  }
  if (custom === 'ui' || element.matches('.hero-actions-entry, button, a') || element.querySelector('button, input, form')) {
    return { kind: 'align', preferredRole: 'UI' };
  }
  if (custom === 'grid') {
    return { kind: 'align', preferredRole: 'GRID' };
  }
  if (custom === 'code' || element.matches('.hero-tech-entry, .hero-typewriter-entry, .hero-links-entry')) {
    return { kind: 'type', preferredRole: 'CODE' };
  }
  return { kind: 'type', preferredRole: 'TYPE' };
}

function createArrowSvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M2 1.5L13.5 7.2L8.1 9.1L5.8 14.2L2 1.5Z');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('stroke', '#08080a');
  path.setAttribute('stroke-width', '1.1');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

function edgeParkPos(idx, w, h) {
  const side = idx % 4;
  if (side === 0) return { x: -120, y: h * (0.18 + ((idx * 17) % 65) / 100) };
  if (side === 1) return { x: w + 45, y: h * (0.2 + ((idx * 23) % 62) / 100) };
  if (side === 2) return { x: w * (0.15 + ((idx * 19) % 70) / 100), y: -65 };
  return { x: w * (0.15 + ((idx * 21) % 70) / 100), y: h + 55 };
}

function drawSelection(layer, bounds, role, kind, delay, duration) {
  const frame = document.createElement('div');
  frame.className = 'build-selection';
  frame.dataset.role = role;
  frame.dataset.kind = kind;

  const compact = window.innerWidth < 768;
  const pad = compact ? 2 : 5;
  const left = Math.max(4, Math.min(window.innerWidth - 36, bounds.left + window.scrollX - pad));
  const top = Math.max(4, bounds.top + window.scrollY - pad);
  const width = Math.min(window.innerWidth - left - 6, bounds.width + pad * 2);
  const height = bounds.height + pad * 2;

  frame.style.left = `${left}px`;
  frame.style.top = `${top}px`;
  frame.style.width = `${Math.max(28, width)}px`;
  frame.style.height = `${Math.max(20, height)}px`;
  frame.style.setProperty('--build-delay', `${delay}ms`);
  frame.style.setProperty('--build-duration', `${duration}ms`);
  frame.style.setProperty('--frame-w', `${Math.max(40, width - 12)}px`);
  frame.style.setProperty('--frame-h', `${Math.max(20, height - 16)}px`);

  if (compact || bounds.top < 88 || bounds.right > window.innerWidth - 96) {
    frame.dataset.insetLabel = '';
  }

  // Progress bar along bottom edge
  const prog = document.createElement('span');
  prog.className = 'build-progress';
  frame.appendChild(prog);

  // 4 Corner resize handles
  ['tl', 'tr', 'bl', 'br'].forEach((corner) => {
    const c = document.createElement('span');
    c.className = `build-corner build-corner--${corner}`;
    frame.appendChild(c);
  });

  // Status badge with real pixel dimensions
  const tag = document.createElement('span');
  tag.className = 'build-tag';
  const dot = document.createElement('span');
  dot.className = 'build-tag-dot';
  const label = document.createElement('span');
  label.textContent = kind === 'type' ? `${role} // WRITING` : `${role} // ALIGNING`;
  const dim = document.createElement('span');
  dim.className = 'build-tag-dim';
  dim.textContent = `${Math.round(bounds.width)}×${Math.round(bounds.height)}`;
  tag.append(dot, label, dim);
  frame.appendChild(tag);

  // Blinking typing caret inside typing frames
  if (kind === 'type') {
    const caret = document.createElement('span');
    caret.className = 'build-caret';
    frame.appendChild(caret);
  }

  layer.appendChild(frame);
  return frame;
}

/**
 * Collaborative Edge-Exiting Agentic Scroll-Build System:
 * - Agents enter from screen edges on scroll (both DOWN and UP),
 *   divide visible elements among themselves, type text / drag-align layout boxes,
 *   and cleanly exit off the screen edges once finished (no idle orbiting).
 */
export function initScrollBuild(root) {
  if (!root || !('IntersectionObserver' in window) || !Element.prototype.animate) {
    return () => {};
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return () => {};

  const compact = window.innerWidth < 768;

  const layer = document.createElement('div');
  layer.className = 'build-overlay';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const swarmLayer = document.createElement('div');
  swarmLayer.className = 'build-swarm';
  swarmLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(swarmLayer);

  const pool = compact ? AGENT_POOL.slice(0, 6) : AGENT_POOL;
  const agents = pool.map((spec, idx) => {
    const el = document.createElement('div');
    el.className = 'swarm-cursor';
    el.dataset.role = spec.role;
    el.dataset.active = 'false';

    if (spec.kind === 'type') {
      const caret = document.createElement('span');
      caret.className = 'swarm-cursor-caret';
      el.appendChild(caret);
    } else {
      el.appendChild(createArrowSvg());
    }

    const pill = document.createElement('span');
    pill.className = 'swarm-cursor-pill';
    pill.textContent = `${spec.role} · ${spec.action}`;
    el.appendChild(pill);
    swarmLayer.appendChild(el);

    const park = edgeParkPos(idx, window.innerWidth, window.innerHeight);
    return {
      ...spec,
      idx,
      el,
      x: park.x,
      y: park.y,
      task: null, // { start, duration, delay, docLeft, docTop, width, height, kind }
      busyUntil: 0,
    };
  });

  // Animate each agent: either actively typing/aligning its assigned element, or exiting off screen edge
  let swarmRaf = 0;
  const animateAgents = (now) => {
    swarmRaf = requestAnimationFrame(animateAgents);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];

      if (a.task && now <= a.busyUntil) {
        const tRaw = (now - (a.task.start + a.task.delay)) / a.task.duration;
        const p = Math.max(0, Math.min(1, tRaw));
        const vx = a.task.docLeft - scrollX;
        const vy = a.task.docTop - scrollY;
        const bw = a.task.width;
        const bh = a.task.height;

        let targetX;
        let targetY;

        if (a.task.kind === 'type') {
          // Typing I-beam sweeps across lines of text smoothly
          if (p < 0.45) {
            const lp = p / 0.45;
            targetX = vx + 10 + bw * 0.85 * lp;
            targetY = vy + Math.min(20, bh * 0.28);
          } else {
            const lp = (p - 0.45) / 0.55;
            targetX = vx + 10 + bw * 0.82 * lp;
            targetY = vy + Math.min(bh - 14, bh * 0.68);
          }
        } else {
          // Align pointer grabs element corner -> drags into exact alignment -> snaps bottom-right corner
          if (p < 0.55) {
            const ap = p / 0.55;
            targetX = vx + bw * (0.12 + ap * 0.78);
            targetY = vy + bh * (0.18 + ap * 0.32);
          } else {
            const ap = (p - 0.55) / 0.45;
            targetX = vx + bw * (0.9 - ap * 0.04);
            targetY = vy + bh * (0.5 + ap * 0.42);
          }
        }

        a.el.dataset.active = 'true';
        a.x += (targetX - a.x) * 0.22;
        a.y += (targetY - a.y) * 0.22;
      } else {
        // Done with job -> fly straight off nearest screen edge and hide!
        a.task = null;
        const park = edgeParkPos(a.idx, w, h);
        a.x += (park.x - a.x) * 0.14;
        a.y += (park.y - a.y) * 0.14;

        const offScreen = a.x < -30 || a.x > w + 10 || a.y < -25 || a.y > h + 10;
        if (offScreen) {
          a.el.dataset.active = 'false';
        }
      }

      a.el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
    }
  };
  swarmRaf = requestAnimationFrame(animateAgents);

  const pending = new Set();
  const playing = new Map();
  const activeFrames = new Map();
  const maxFrames = compact ? 6 : 10;

  // Pick a non-busy agent of matching kind (type vs align) so agents divide work cleanly!
  const assignAgent = (kind, preferredRole, rect, delay, duration) => {
    const now = performance.now();
    const free = agents.filter((a) => now > a.busyUntil);
    const poolToSearch = free.length > 0 ? free : agents;
    const chosen =
      poolToSearch.find((a) => a.role === preferredRole) ||
      poolToSearch.find((a) => a.kind === kind) ||
      poolToSearch[0];

    if (!chosen) return chosen;

    chosen.task = {
      start: now,
      delay,
      duration,
      docLeft: rect.left + window.scrollX,
      docTop: rect.top + window.scrollY,
      width: Math.max(48, rect.width),
      height: Math.max(24, rect.height),
      kind,
    };
    chosen.busyUntil = now + delay + duration + 160;
    return chosen;
  };

  const buildElement = (target, rect, index = 0) => {
    if (!pending.has(target)) return;
    pending.delete(target);
    target.removeAttribute('data-build-pending');

    playing.get(target)?.cancel();
    activeFrames.get(target)?.remove();

    const { kind, preferredRole } = classifyElement(target);
    const isPortrait = target.matches('.hero-portrait-entry');
    const delay = isPortrait ? 60 : Math.min(index, 6) * (compact ? 70 : 105);
    const duration = isPortrait ? 1350 : compact ? 1100 : 1480;

    const assigned =
      rect.width > 40 && rect.height > 16
        ? assignAgent(kind, preferredRole, rect, delay, duration)
        : null;
    const role = assigned ? assigned.role : preferredRole;

    const canDrawFrame =
      rect.width > 48 &&
      rect.height > 18 &&
      layer.childElementCount < maxFrames;

    const frame = canDrawFrame ? drawSelection(layer, rect, role, kind, delay, duration) : null;
    if (frame) activeFrames.set(target, frame);

    // Type elements reveal via horizontal line-writing wipe;
    // Align elements visibly enter slightly offset & snap cleanly into exact final alignment!
    const offsetSign = (index % 2 === 0 ? -1 : 1) * (compact ? 8 : 16);
    const keyframes = isPortrait
      ? [
          { opacity: 0, transform: 'translate3d(14px, 14px, 0) scale(0.95)', offset: 0 },
          { opacity: 0.9, transform: 'translate3d(4px, 4px, 0) scale(0.985)', offset: 0.6 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.9 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 1 },
        ]
      : kind === 'type'
      ? [
          { opacity: 0.04, clipPath: 'inset(-2px 100% -2px -2px)', transform: 'translate3d(0, 6px, 0)', offset: 0 },
          { opacity: 0.6, clipPath: 'inset(-2px 52% -2px -2px)', transform: 'translate3d(0, 2px, 0)', offset: 0.42 },
          { opacity: 1, clipPath: 'inset(-2px 0% -2px -2px)', transform: 'translate3d(0, 0, 0)', offset: 0.86 },
          { opacity: 1, clipPath: 'inset(-2px 0% -2px -2px)', transform: 'translate3d(0, 0, 0)', offset: 1 },
        ]
      : [
          { opacity: 0.06, transform: `translate3d(${offsetSign}px, 14px, 0) scale(0.95)`, offset: 0 },
          { opacity: 0.78, transform: `translate3d(${offsetSign * 0.45}px, 6px, 0) scale(0.975)`, offset: 0.45 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.85 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 1 },
        ];

    const animation = target.animate(keyframes, {
      duration,
      delay,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'backwards',
    });

    playing.set(target, animation);
    const cleanup = () => {
      playing.delete(target);
      if (frame) {
        window.setTimeout(() => {
          frame.remove();
          if (activeFrames.get(target) === frame) activeFrames.delete(target);
        }, 160);
      }
    };
    animation.onfinish = cleanup;
    animation.oncancel = cleanup;
  };

  // Bidirectional observer: rebuilds on scroll DOWN and on scroll UP
  const observer = new IntersectionObserver(
    (entries) => {
      let idx = 0;
      for (const entry of entries) {
        const { target, isIntersecting, boundingClientRect } = entry;
        if (isIntersecting) {
          if (pending.has(target)) {
            buildElement(target, boundingClientRect, idx++);
          }
        } else {
          const farOutside =
            boundingClientRect.bottom < -70 ||
            boundingClientRect.top > window.innerHeight + 70;
          if (farOutside && !target.contains(document.activeElement)) {
            playing.get(target)?.cancel();
            activeFrames.get(target)?.remove();
            activeFrames.delete(target);
            target.setAttribute('data-build-pending', '');
            pending.add(target);
          }
        }
      }
    },
    { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
  );

  const tracked = new Set();
  const registerElement = (element) => {
    if (tracked.has(element)) return;
    tracked.add(element);
    if (!element.contains(document.activeElement)) {
      element.setAttribute('data-build-pending', '');
      pending.add(element);
    }
    observer.observe(element);
  };

  root.querySelectorAll(BUILD_SELECTORS).forEach(registerElement);

  const triggerVisibleNow = () => {
    let idx = 0;
    Array.from(pending).forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.99 && rect.bottom > 1) {
        buildElement(el, rect, idx++);
      }
    });
  };
  requestAnimationFrame(triggerVisibleNow);

  let scrollSweepScheduled = false;
  const onScrollSweep = () => {
    if (scrollSweepScheduled) return;
    scrollSweepScheduled = true;
    requestAnimationFrame(() => {
      scrollSweepScheduled = false;
      triggerVisibleNow();
    });
  };
  window.addEventListener('scroll', onScrollSweep, { passive: true });

  const mutator = new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches(BUILD_SELECTORS)) registerElement(node);
        node.querySelectorAll?.(BUILD_SELECTORS).forEach(registerElement);
      });
    }
    requestAnimationFrame(triggerVisibleNow);
  });
  mutator.observe(root, { childList: true, subtree: true });

  const revealFocused = (event) => {
    const target = event.target.closest?.(BUILD_SELECTORS);
    if (!target) return;
    pending.delete(target);
    target.removeAttribute('data-build-pending');
    playing.get(target)?.finish();
  };
  root.addEventListener('focusin', revealFocused);

  const dispose = () => {
    cancelAnimationFrame(swarmRaf);
    observer.disconnect();
    mutator.disconnect();
    window.removeEventListener('scroll', onScrollSweep);
    root.removeEventListener('focusin', revealFocused);
    pending.forEach((element) => element.removeAttribute('data-build-pending'));
    pending.clear();
    playing.forEach((animation) => animation.cancel());
    playing.clear();
    activeFrames.forEach((f) => f.remove());
    activeFrames.clear();
    layer.remove();
    swarmLayer.remove();
    reducedMotion.removeEventListener('change', dispose);
  };
  reducedMotion.addEventListener('change', dispose);

  return dispose;
}
