import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { TranslationContent } from '../data/content';

interface HeroProps {
  t: TranslationContent['hero'];
}

export function Hero({ t }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bgVideoRef = useRef<HTMLVideoElement>(null);

  const [isMobileMode, setIsMobileMode] = useState(false);
  const [isHoveringStage, setIsHoveringStage] = useState(false);
  const [isOverCenter, setIsOverCenter] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 1440, height: 900 });

  // Play silent, borderless curated background craft film (0 audio tracks, 0px black bars)
  useEffect(() => {
    const vid = bgVideoRef.current;
    if (!vid) return;
    vid.defaultMuted = true;
    vid.muted = true;
    vid.volume = 0;
    vid.playbackRate = 0.68;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      vid.pause();
      return;
    }
    void vid.play().catch(() => {});
  }, []);

  // Detect mobile / narrow / touch viewports for automatic scroll-driven reveal
  // Ignore pure height-only resizes on mobile (iOS Safari address bar collapsing) to prevent any jump
  useEffect(() => {
    let lastWidth = -1;
    const updateMode = () => {
      const w = window.innerWidth;
      if (lastWidth === w) return;
      lastWidth = w;
      const narrow = w < 1024;
      const coarse = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      setIsMobileMode(narrow || coarse);
      setStageSize({ width: w, height: window.screen?.height || window.innerHeight });
    };
    updateMode();
    window.addEventListener('resize', updateMode);
    return () => window.removeEventListener('resize', updateMode);
  }, []);

  // Scroll progress across the Hero section:
  // - On mobile (h-[215vh]), 0 -> 1 drives the automatic centered circular reveal
  // - On desktop (h-screen), drives subtle exit parallax
  const { scrollYProgress: mobileScrollProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const { scrollYProgress: exitScrollProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Desktop hover sphere spring coordinates
  const rawX = useMotionValue(720);
  const rawY = useMotionValue(450);
  const rawRadius = useMotionValue(0);

  const springX = useSpring(rawX, { damping: 26, stiffness: 280, mass: 0.3 });
  const springY = useSpring(rawY, { damping: 26, stiffness: 280, mass: 0.3 });
  const springHoverRadius = useSpring(rawRadius, { damping: 24, stiffness: 240, mass: 0.35 });

  // Mobile automatic scroll-driven sphere radius (opens smoothly from 8% -> 72% scroll, holds to 100%)
  const maxMobileRadius = Math.hypot(stageSize.width * 0.55, stageSize.height * 0.58);
  const rawMobileRadius = useTransform(
    mobileScrollProgress,
    [0.08, 0.72, 1],
    [0, maxMobileRadius, maxMobileRadius]
  );
  const springMobileRadius = useSpring(rawMobileRadius, {
    damping: 30,
    stiffness: 210,
    mass: 0.35,
  });

  const mobileRingOpacity = useTransform(mobileScrollProgress, [0.06, 0.16, 0.68, 0.8], [0, 1, 1, 0]);
  const mobileHintOpacity = useTransform(mobileScrollProgress, [0, 0.25], [1, 0]);

  const desktopClipPath = useMotionTemplate`circle(${springHoverRadius}px at ${springX}px ${springY}px)`;
  const mobileClipPath = useMotionTemplate`circle(${springMobileRadius}px at 50% 52%)`;

  const desktopRingScale = useTransform(springHoverRadius, (r) => r / 100);
  const mobileRingScale = useTransform(springMobileRadius, (r) => r / 100);

  const bgScale = useTransform(exitScrollProgress, [0, 1], [1.0, 1.07]);
  const bgY = useTransform(exitScrollProgress, [0, 1], ['0%', '6%']);
  const textY = useTransform(exitScrollProgress, [0, 1], ['0%', '-8%']);

  // Update desktop hover radius
  useEffect(() => {
    if (isMobileMode) {
      rawRadius.set(0);
      return;
    }

    if (!isHoveringStage) {
      rawRadius.set(0);
    } else if (isOverCenter) {
      const targetR = stageRef.current
        ? Math.min(210, Math.max(150, stageRef.current.clientWidth * 0.145))
        : 200;
      rawRadius.set(targetR);
    } else {
      rawRadius.set(22);
    }
  }, [isHoveringStage, isOverCenter, isMobileMode, rawRadius]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMobileMode || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    rawX.set(x);
    rawY.set(y);

    const nx = x / rect.width;
    const ny = y / rect.height;
    const inCorner =
      (nx < 0.16 && ny < 0.16) ||
      (nx > 0.84 && ny < 0.18) ||
      (nx < 0.12 && ny > 0.78) ||
      (nx > 0.86 && ny > 0.76);

    setIsOverCenter(!inCorner);
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      className={`relative w-full bg-[#EFEAE0] ${
        isMobileMode ? 'h-[215vh]' : 'h-screen min-h-[680px]'
      }`}
    >
      {/* Sticky full-viewport stage: uses fixed 100lvh so iOS Safari's collapsing address bar NEVER zooms/resizes the images */}
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={(e) => {
          if (isMobileMode || !stageRef.current) return;
          const rect = stageRef.current.getBoundingClientRect();
          rawX.jump(e.clientX - rect.left);
          rawY.jump(e.clientY - rect.top);
          setIsHoveringStage(true);
        }}
        onMouseLeave={() => {
          setIsHoveringStage(false);
          setIsOverCenter(false);
        }}
        data-cursor={isMobileMode ? undefined : 'hidden'}
        className="sticky top-0 h-[100lvh] w-full overflow-hidden bg-[#EFEAE0] select-none lg:h-screen lg:min-h-[680px]"
      >
        {/* ================================================================
            BASE LAYER — Adult Oriol Babot + Silent Borderless Craft Film + "EXACT SCIENCE"
           ================================================================ */}
        <div className="absolute inset-0">
          <motion.img
            style={{ scale: isMobileMode ? 1 : bgScale, y: isMobileMode ? 0 : bgY }}
            src="/images/hero-adult-luxury.jpg"
            alt="Oriol Babot — Pastry Chef in luxury patisserie atelier"
            className="absolute inset-0 h-full w-full object-cover object-[50%_18%] lg:object-center"
          />

          {/* 30% masked silent borderless patisserie craft video projected softly around Adult Oriol */}
          <motion.div
            aria-hidden="true"
            style={{
              scale: isMobileMode ? 1 : bgScale,
              y: isMobileMode ? 0 : bgY,
              WebkitMaskImage:
                'radial-gradient(ellipse 22% 44% at 50% 46%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.36) 48%, rgba(0,0,0,1) 80%)',
              maskImage:
                'radial-gradient(ellipse 22% 44% at 50% 46%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.36) 48%, rgba(0,0,0,1) 80%)',
            }}
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-30 mix-blend-multiply"
          >
            <video
              ref={bgVideoRef}
              src="/videos/hero-memories-bg.mp4?v=heritage"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              className="absolute inset-0 h-full w-full object-cover object-center brightness-[1.04] contrast-[1.08] saturate-[0.82] sepia-[0.12]"
            />
          </motion.div>

          {/* Gentle warm raw-ecru editorial gradient — slightly stronger at lower third on mobile for effortless legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#EFEAE0]/28 via-[#EFEAE0]/18 to-[#EFEAE0]/92 lg:via-transparent lg:to-[#EFEAE0]/84"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#EFEAE0] via-[#EFEAE0]/70 to-transparent lg:h-28 lg:via-transparent"
          />

          {/* Centered Monumental Typography anchored inside fixed 100svh so it stays cleanly above Safari's toolbar and never shifts */}
          <motion.div
            style={{ y: isMobileMode ? 0 : textY }}
            className="absolute top-0 right-0 left-0 z-10 flex h-[100svh] flex-col items-center justify-end px-6 pb-24 text-center sm:pb-24 lg:inset-0 lg:h-full lg:pb-20"
          >
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mb-3 font-display text-[10px] font-semibold tracking-[0.3em] uppercase text-[#1A1613]/85 drop-shadow-[0_1px_12px_rgba(239,234,224,0.95)] md:mb-3.5 md:text-[11px]"
            >
              {t.eyebrow}
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[clamp(2.3rem,10.5vw,4.6rem)] font-bold leading-[0.9] tracking-[-0.04em] uppercase text-[#1A1613] drop-shadow-[0_2px_28px_rgba(239,234,224,0.92)] lg:text-[clamp(2.5rem,6.2vw,5.8rem)] lg:leading-[0.88]"
            >
              {t.scienceLines.map((line, i) => (
                <span
                  key={line}
                  className={`block ${i === t.scienceLines.length - 1 ? 'text-[#966D31]' : ''}`}
                >
                  {line}
                </span>
              ))}
            </motion.h1>
          </motion.div>
        </div>

        {/* ================================================================
            REVEAL SPHERE LAYER ("LA RODONA") — Full-Bleed Childhood Oriol ("Babot" hat) on Exact #EFEAE0 + "PASTRY IS AN ART"
           ================================================================ */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-20 will-change-[clip-path] [transform:translate3d(0,0,0)]"
          style={{
            clipPath: isMobileMode ? mobileClipPath : desktopClipPath,
            backgroundColor: '#EFEAE0',
          }}
        >
          {/* Seamless full-bleed 16:9 portrait on exact #EFEAE0 raw ecru — aligned high with adult Oriol */}
          <motion.img
            style={{ scale: isMobileMode ? 1 : bgScale, y: isMobileMode ? 0 : bgY }}
            src="/images/hero-child-art.jpg"
            alt="Young Oriol Babot wearing a Babot chef hat with a wooden rolling pin"
            className="absolute inset-0 h-full w-full object-cover object-[50%_18%] lg:object-center"
          />

          {/* Pure seamless #EFEAE0 bottom dissolve so it flows invisibly into #about with zero seam */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#EFEAE0] via-[#EFEAE0]/65 to-transparent lg:h-32 lg:via-transparent"
          />

          {/* Matching Centered Typography anchored inside identical fixed 100svh */}
          <motion.div
            style={{ y: isMobileMode ? 0 : textY }}
            className="absolute top-0 right-0 left-0 z-10 flex h-[100svh] flex-col items-center justify-end px-6 pb-24 text-center sm:pb-24 lg:inset-0 lg:h-full lg:pb-20"
          >
            <span className="mb-3 font-display text-[10px] font-semibold tracking-[0.3em] uppercase text-[#1A1613]/85 drop-shadow-[0_1px_12px_rgba(239,234,224,0.95)] md:mb-3.5 md:text-[11px]">
              {t.eyebrow}
            </span>

            <p className="font-display text-[clamp(2.3rem,10.5vw,4.6rem)] font-bold leading-[0.9] tracking-[-0.04em] uppercase text-[#1A1613] drop-shadow-[0_2px_28px_rgba(239,234,224,0.92)] lg:text-[clamp(2.5rem,6.2vw,5.8rem)] lg:leading-[0.88]">
              {t.artLines.map((line, i) => (
                <span
                  key={line}
                  className={`block ${i === t.artLines.length - 1 ? 'text-[#966D31]' : ''}`}
                >
                  {line}
                </span>
              ))}
            </p>
          </motion.div>
        </motion.div>

        {/* Delicate Tactile Ring — pure GPU scale (zero layout thrashing on mobile scroll) */}
        {isMobileMode ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-[52%] left-1/2 z-30 h-[200px] w-[200px] rounded-full border border-[#966D31]/70 will-change-transform"
            style={{
              scale: mobileRingScale,
              translateX: '-50%',
              translateY: '-50%',
              opacity: mobileRingOpacity,
            }}
          />
        ) : (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-30 h-[200px] w-[200px] rounded-full border border-[#966D31]/75 shadow-[0_0_32px_rgba(150,109,49,0.20)] will-change-transform"
            style={{
              x: springX,
              y: springY,
              scale: desktopRingScale,
              translateX: '-50%',
              translateY: '-50%',
              opacity: isHoveringStage ? 1 : 0,
            }}
          />
        )}

        {/* Subtle Bottom Hint — pinned inside 100svh on mobile so it sits visibly above Safari's toolbar and never shifts */}
        <div className="pointer-events-none absolute top-0 right-0 left-0 z-30 h-[100svh] lg:inset-0 lg:h-full">
          <motion.div
            style={{ opacity: isMobileMode ? mobileHintOpacity : 1 }}
            className="absolute bottom-6 left-6 whitespace-nowrap md:bottom-6 md:left-1/2 md:-translate-x-1/2"
          >
            <span className="font-display text-[10px] font-semibold tracking-[0.26em] uppercase text-[#1A1613]/65">
              {isMobileMode ? t.mobileScrollHint : t.hoverHint}
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
