import { useRef } from 'react';
import { motion, useScroll, useTransform, MotionValue } from 'framer-motion';
import { Lang, TranslationContent } from '../data/content';
import { BarcelonaHistoryMap } from './BarcelonaHistoryMap';

interface AboutSectionProps {
  lang: Lang;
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

export function AboutSection({ lang, t }: AboutSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.92', 'center 0.52'],
  });

  const words = t.lead.split(' ');
  const highlightSet = new Set(t.highlightWords.map((w) => w.toLowerCase()));

  return (
    <section
      id="about"
      className="relative border-t border-[#1A1613]/10 bg-[#EFEAE0]"
    >
      <div className="mx-auto flex min-h-[100lvh] max-w-[1260px] flex-col justify-center px-6 py-20 md:min-h-screen md:px-16 md:py-24">
        {/* Eyebrow */}
        <p className="mb-7 font-display text-[11px] font-semibold tracking-[0.32em] uppercase text-[#72675D] md:mb-12">
          {t.eyebrow}
        </p>

        {/* Minh Pham-inspired Word-by-Word Scroll Reveal Statement */}
        <div ref={containerRef} className="max-w-[1120px]">
          <p className="font-display text-[clamp(1.95rem,7.2vw,3.1rem)] font-semibold leading-[1.08] tracking-[-0.03em] md:text-[clamp(2.4rem,4.7vw,4.6rem)] md:leading-[1.06]">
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

        {/* Oriol Babot Vector Signature Logo cleanly centered below the statement */}
        <div className="mt-20 flex w-full items-center justify-center md:mt-14">
          <img
            src="/images/logo.svg"
            alt="Oriol Babot — Chocolatier & Pastry Chef"
            className="h-16 w-auto opacity-88 mix-blend-multiply sm:h-20 md:h-24"
          />
        </div>
      </div>

      {/* Minimalist 3D Architectural Barcelona Map — Black with Crisp White Lines & Subtle Living Motion */}
      <BarcelonaHistoryMap lang={lang} eyebrow={t.historyEyebrow} items={t.history} />
    </section>
  );
}
