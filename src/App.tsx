import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { CONTENT, Lang } from './data/content';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { ArchiveShowcase } from './components/ArchiveShowcase';

function detectInitialLang(): Lang {
  if (typeof navigator === 'undefined') return 'en';
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of langs) {
    const code = raw?.toLowerCase() ?? '';
    if (code.startsWith('ca')) return 'cat';
    if (code.startsWith('es')) return 'es';
    if (code.startsWith('fr')) return 'fr';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => detectInitialLang());
  const content = CONTENT[lang];

  useEffect(() => {
    document.documentElement.lang = lang === 'cat' ? 'ca' : lang;
  }, [lang]);

  // Aristide Benoist-grade exponential lerp smooth scroll on desktop + native 120Hz touch scroll on mobile
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.92,
      smoothWheel: true,
      syncTouch: false,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!target) return;
      const hash = target.getAttribute('href');
      if (!hash || hash === '#') return;
      const el = document.querySelector(hash);
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el as HTMLElement, { offset: 0 });
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#EFEAE0] text-[#1A1613]">
      <CustomCursor />
      <Navbar lang={lang} setLang={setLang} t={content.nav} />

      <main>
        <Hero t={content.hero} />
        <AboutSection lang={lang} t={content.about} />
        <ArchiveShowcase lang={lang} t={content.archive} />
      </main>
    </div>
  );
}

export default App;
