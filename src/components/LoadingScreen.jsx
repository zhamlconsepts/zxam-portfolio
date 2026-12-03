import { useCallback, useEffect, useRef, useState } from 'react';
import './LoadingScreen.css';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*';

function randomChar(seed) {
  return SCRAMBLE_CHARS[Math.floor((Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) * SCRAMBLE_CHARS.length)];
}

export default function LoadingScreen({ onLoadingComplete }) {
  const [phase, setPhase] = useState('playing'); // 'playing' | 'leaving' | 'done'
  const [stage, setStage] = useState('dot'); // 'dot' | 'stem' | 'zxam' | 'morph' | 'portfolio'
  const [chars, setChars] = useState([]);
  const [subVisible, setSubVisible] = useState(false);
  const doneRef = useRef(false);

  const finishIntro = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase('leaving');
    onLoadingComplete();
  }, [onLoadingComplete]);

  useEffect(() => {
    if (phase === 'done') return;
    if (phase === 'leaving') {
      const removal = window.setTimeout(() => setPhase('done'), 420);
      return () => window.clearTimeout(removal);
    }

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || window.location.hash) {
      finishIntro();
      return;
    }

    document.documentElement.classList.add('portfolio-intro-active');
    const start = performance.now();
    let rafId = 0;
    let previousSeed = -1;

    const tick = (now) => {
      const t = now - start;
      const frameSeed = Math.floor(t / 38);
      if (frameSeed === previousSeed) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      previousSeed = frameSeed;

      if (t < 220) {
        // Stage 1a: Single luminous dot (.)
        setStage('dot');
      } else if (t < 560) {
        // Stage 1b: Dot grows stem into (!) and tilts/snaps
        setStage('stem');
      } else if (t < 1720) {
        // Stage 2: Random characters scramble & lock into ZXAM
        const target = 'ZXAM';
        const p = Math.min(1, (t - 560) / 760);
        const locked = Math.floor(p * target.length + 0.001);
        const nextChars = target.split('').map((ch, idx) => {
          if (idx < locked) return { ch, locked: true, active: false };
          return {
            ch: randomChar(frameSeed + idx * 17 + 3),
            locked: false,
            active: idx === locked,
          };
        });
        setStage('zxam');
        setChars(nextChars);
      } else if (t < 2750) {
        // Stage 3: ZXAM scrambles & expands letter-by-letter into PORTFOLIO
        const from = 'ZXAM     ';
        const to = 'PORTFOLIO';
        const elapsed = t - 1720;
        const p = Math.min(1, elapsed / 840);
        const locked = Math.floor(p * to.length + 0.001);
        const visibleCount = Math.min(to.length, Math.max(4, Math.round(4 + p * 5.6)));
        const nextChars = [];
        for (let i = 0; i < visibleCount; i++) {
          if (i < locked) {
            nextChars.push({ ch: to[i], locked: true, active: false });
          } else if (p < 0.14 && i < 4) {
            nextChars.push({ ch: from[i], locked: false, active: i === locked });
          } else {
            nextChars.push({
              ch: randomChar(frameSeed * 1.3 + i * 29),
              locked: false,
              active: i === locked,
            });
          }
        }
        setStage(locked >= to.length ? 'portfolio' : 'morph');
        setChars(nextChars);
        if (locked >= to.length - 1) setSubVisible(true);
      } else if (t < 3700) {
        setStage('portfolio');
        setChars('PORTFOLIO'.split('').map((ch) => ({ ch, locked: true, active: false })));
        setSubVisible(true);
      } else {
        finishIntro();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const keydown = (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') finishIntro();
    };
    const motionChanged = () => {
      if (motion.matches) finishIntro();
    };

    window.addEventListener('keydown', keydown);
    motion.addEventListener('change', motionChanged);

    return () => {
      document.documentElement.classList.remove('portfolio-intro-active');
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', keydown);
      motion.removeEventListener('change', motionChanged);
    };
  }, [phase, finishIntro]);

  if (phase === 'done') return null;

  return (
    <div className={`wordmark-intro ${phase === 'leaving' ? 'wordmark-intro--leaving' : ''}`}>
      <span className="sr-only" role="status">ZXAM portfolio</span>

      <div className={`intro-portrait ${subVisible ? 'intro-portrait--formed' : ''}`} aria-hidden="true">
        {[0, 1, 2, 3].map(part => <span key={part} />)}
      </div>
      <div className={`wordmark-intro__stage ${subVisible ? 'wordmark-intro__stage--signed' : ''}`} aria-hidden="true">
        {(stage === 'dot' || stage === 'stem') ? (
          <div className={`wordmark-intro__spark ${stage === 'stem' ? 'wordmark-intro__spark--stem' : ''}`}>
            <span className="wordmark-intro__ring" />
            <span className="wordmark-intro__stem" />
            <span className="wordmark-intro__dot" />
          </div>
        ) : (
          <div className="wordmark-intro__word-wrap">
            <div className="wordmark-intro__word" data-stage={stage}>
              {chars.map((item, idx) => (
                <span
                  key={idx}
                  className={`wordmark-intro__char ${
                    item.locked
                      ? 'wordmark-intro__char--locked'
                      : item.active
                      ? 'wordmark-intro__char--active'
                      : 'wordmark-intro__char--scramble'
                  }`}
                >
                  {item.ch}
                </span>
              ))}
            </div>

            <div className={`wordmark-intro__sub ${subVisible ? 'wordmark-intro__sub--visible' : ''}`}>
              <span className="wordmark-intro__sub-dot" />
              <span>ABLAKIMOV JAMSHID // FRONTEND ARCHITECT</span>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        className="wordmark-intro__skip"
        onClick={finishIntro}
        disabled={phase === 'leaving'}
      >
        O‘tkazib yuborish <span aria-hidden="true">↵</span>
      </button>
    </div>
  );
}
