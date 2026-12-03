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


// Keep the original text nodes, line breaks, accessibility tree and React ownership.
// A live Range covers only the letters the writer has yet to reach.
function textWriter(target, highlight) {
  if (!highlight) return null;
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const spans = [];
  let length = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.data.trim() || !node.parentElement.getClientRects().length) continue;
    spans.push({ node, start: length });
    length += node.length;
  }
  if (!length) return null;
  const tail = document.createRange();
  tail.setStart(spans[0].node, 0);
  tail.setEndAfter(spans.at(-1).node);
  highlight.add(tail);
  const caret = document.createRange();
  let index = 0;
  return {
    update(progress) {
      const count = Math.floor(progress * length);
      while (index + 1 < spans.length && count >= spans[index + 1].start) index++;
      const { node, start } = spans[index];
      if (!node.isConnected) return null;
      caret.setStart(node, Math.min(node.length, count - start));
      caret.collapse(true);
      tail.setStart(caret.startContainer, caret.startOffset);
      return caret.getBoundingClientRect();
    },
    finish() { highlight.delete(tail); }
  };
}

export function initScrollBuild(root) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!root || motion.matches || !window.IntersectionObserver) return () => {};
  const compact = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const highlight = window.CSS?.highlights && window.Highlight ? new Highlight() : null;
  if (highlight) CSS.highlights.set('zxam-unwritten', highlight);
  const layer = document.createElement('div');
  layer.className = 'build-swarm';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  const pending = new Set();
  const seen = new WeakSet();
  const queue = new Set();
  const active = new Map();
  let frame = 0;

  function finish(el) {
    pending.delete(el);
    queue.delete(el);
    el.removeAttribute('data-build-pending');
    const job = active.get(el);
    if (!job) return;
    job.writer?.finish();
    job.cursor.remove();
    job.selection?.remove();
    el.style.clipPath = job.clip;
    el.style.translate = job.translate;
    active.delete(el);
  }

  function start(el, now) {
    const {kind, preferredRole} = classifyElement(el);
    const writer = kind === 'type' ? textWriter(el, highlight) : null;
    const media = preferredRole === 'MEDIA';
    const cursor = document.createElement('div');
    cursor.className = 'swarm-cursor';
    cursor.dataset.role = preferredRole;
    cursor.dataset.active = 'true';
    const label = document.createElement('span');
    label.className = 'swarm-cursor-pill';
    label.textContent = writer ? 'TYPE' : media ? 'SELECT' : 'LAYOUT';
    cursor.append(createArrowSvg(), label);
    layer.append(cursor);
    const selection = media ? document.createElement('div') : null;
    if (selection) {
      selection.className = 'desktop-selection';
      layer.prepend(selection);
    }
    active.set(el, {cursor, writer, selection, now, clip: el.style.clipPath,
      translate: el.style.translate, duration: writer ? Math.min(1600, 550 + el.textContent.length * 5) : 850});
    el.removeAttribute('data-build-pending');
  }

  function tick(now) {
    frame = 0;
    for (const el of queue) {
      if (active.size >= (compact ? 3 : 5)) break;
      queue.delete(el);
      start(el, now);
    }
    for (const [el, job] of active) {
      const p = Math.min(1, (now - job.now) / job.duration);
      const rect = el.getBoundingClientRect();
      if (!el.isConnected || p >= 1 || rect.bottom < 0 || rect.top > innerHeight) {
        finish(el);
        continue;
      }
      let x, y;
      if (job.writer) {
        const caret = job.writer.update(p);
        x = caret?.right ?? rect.left;
        y = caret?.bottom ?? rect.top;
      } else if (job.selection) {
        const w = rect.width * p, h = rect.height * p;
        el.style.clipPath = 'inset(0 ' + (1-p)*100 + '% ' + (1-p)*100 + '% 0)';
        Object.assign(job.selection.style, {left: rect.left+'px', top: rect.top+'px', width:w+'px', height:h+'px'});
        x = rect.left+w;
        y = rect.top+h;
      } else {
        const offset = -Math.min(innerWidth * .52, 460) * (1-p)**3;
        el.style.translate = offset+'px 0';
        const moved = el.getBoundingClientRect();
        x = moved.left + moved.width * .62;
        y = moved.top + Math.min(32, moved.height*.3);
      }
      job.cursor.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    }
    if (active.size || queue.size) frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (pending.has(entry.target)) queue.add(entry.target);
    }
    if (!frame && queue.size) frame = requestAnimationFrame(tick);
  });
  function register(el) {
    if (seen.has(el)) return;
    seen.add(el);
    if (el.contains(document.activeElement)) return;
    pending.add(el);
    el.setAttribute('data-build-pending','');
    observer.observe(el);
  }
  root.querySelectorAll(BUILD_SELECTORS).forEach(register);
  const updates = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (!(node instanceof Element)) continue;
      if (node.matches(BUILD_SELECTORS)) register(node);
      node.querySelectorAll(BUILD_SELECTORS).forEach(register);
    }
  });
  updates.observe(root,{childList:true,subtree:true});
  function focus(event) {
    for (let el=event.target; el && el!==root; el=el.parentElement) if (pending.has(el)) finish(el);
  }
  root.addEventListener('focusin',focus);
  const touchHover = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.toggleAttribute('data-scroll-hover',entry.isIntersecting);
  },{rootMargin:'-26% 0px -27% 0px'});
  if (compact) root.querySelectorAll('[data-project-media],#skills .group').forEach(el=>touchHover.observe(el));
  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    updates.disconnect();
    touchHover.disconnect();
    root.querySelectorAll('[data-scroll-hover]').forEach(el=>el.removeAttribute('data-scroll-hover'));
    pending.forEach(finish);
    if (highlight) CSS.highlights.delete('zxam-unwritten');
    layer.remove();
    root.removeEventListener('focusin',focus);
    motion.removeEventListener('change',dispose);
  }
  motion.addEventListener('change',dispose);
  return dispose;
}
