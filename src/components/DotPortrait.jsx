import React from 'react';
import InteractiveDotImage from './InteractiveDotImage';

/**
 * Hero DotPortrait Wrapper
 * Displays the full-background mirror portrait with giant red ZXAM editorial framing
 * and interactive dot scatter-on-hover / re-assemble-on-leave physics.
 */
const DotPortrait = ({ introReady = true }) => {
  return (
    <div className="relative w-full max-w-[290px] sm:max-w-[390px] md:max-w-[420px] lg:max-w-[440px] xl:max-w-[470px] mx-auto flex flex-col items-center justify-center group">
      {/* Subtle Giant Red "ZXAM" Typographic Glow Above/Behind Frame */}
      <div
        className="w-full flex items-center justify-between font-mono text-[10px] tracking-[0.28em] uppercase text-[#e60000] font-bold mb-2 px-0.5 select-none pointer-events-none"
        aria-hidden="true"
      >
        <span>// IDENTITY: ZXAM</span>
        <span className="text-zinc-500">DOT-REACTIVE</span>
      </div>

      <InteractiveDotImage
        src="/assets/zxam-photo-hero.jpg"
        alt="Ablakimov Jamshid (ZXAM) — Mirror Portrait"
        aspectClass="aspect-[3/4] w-full rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.9)]"
        badgeText="ZXAM // HOVER DOTS"
        hoverBadgeText="DOTS // SCATTERING"
        objectPosition="center center"
        dotsOnly
        ready={introReady}
      />
    </div>
  );
};

export default DotPortrait;
