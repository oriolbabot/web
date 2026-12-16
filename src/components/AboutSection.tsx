import { useRef } from 'react';
import { motion, useScroll, useTransform, MotionValue } from 'framer-motion';
import { TranslationContent } from '../data/content';
import { BarcelonaHistoryMap } from './BarcelonaHistoryMap';

interface AboutSectionProps {
  t: TranslationContent['about'];
}

interface WordRevealProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  isHighlight: boolean;
}

function ScrollWord({ word, progress, range, isHighlight }: WordRevealProps) {
  const opacity = useTransform(progress, range, [0.14, 1]);

  return (
    <motion.span
      style={{ opacity }}
      className={`mr-[0.24em] inline-block ${
        isHighlight ? 'text-[#966D31]' : 'text-[#1A1613]'
      }`}
    >
      {word}
    </motion.span>
  );
}

export function AboutSection({ t }: AboutSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.85', 'end 0.45'],
  });

  const words = t.lead.split(' ');
  const highlightSet = new Set(t.highlightWords.map((w) => w.toLowerCase()));

  return (
    <section
      id="about"
      className="relative border-t border-[#1A1613]/10 bg-[#EFEAE0] pt-28 md:pt-44"
    >
      <div className="mx-auto max-w-[1260px] px-6 pb-20 md:px-16 md:pb-28">
        {/* Eyebrow */}
        <p className="mb-10 font-display text-[11px] font-semibold tracking-[0.32em] uppercase text-[#72675D] md:mb-14">
          {t.eyebrow}
        </p>

        {/* Minh Pham-inspired Word-by-Word Scroll Reveal Statement */}
        <div ref={containerRef} className="max-w-[1100px]">
          <p className="font-display text-[clamp(2rem,4.7vw,4.6rem)] font-semibold leading-[1.06] tracking-[-0.03em]">
            {words.map((word, idx) => {
              const start = idx / words.length;
              const end = start + 1 / words.length;
              const clean = word.toLowerCase();
              const isHighlight = highlightSet.has(clean);
              return (
                <ScrollWord
                  key={`${word}-${idx}`}
                  word={word}
                  progress={scrollYProgress}
                  range={[start, end]}
                  isHighlight={isHighlight}
                />
              );
            })}
          </p>
        </div>
      </div>

      {/* Minimalist 3D Architectural Barcelona Map — Black with Crisp White Lines & Subtle Living Motion */}
      <BarcelonaHistoryMap eyebrow={t.historyEyebrow} items={t.history} />
    </section>
  );
}
