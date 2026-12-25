import { useEffect, useState } from 'react';
import { Instagram, Linkedin, Mail } from 'lucide-react';
import { Lang, SOCIAL_LINKS, TranslationContent } from '../data/content';

interface NavbarProps {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: TranslationContent['nav'];
}

const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'cat', label: 'CAT' },
  { code: 'es', label: 'ES' },
  { code: 'fr', label: 'FR' },
];

export function Navbar({ lang, setLang, t }: NavbarProps) {
  const [topDark, setTopDark] = useState(false);
  const [bottomDark, setBottomDark] = useState(false);

  // Smoothly adapt fixed chrome colors as the dark sections (#history 3D Barcelona map & #work chocolate velvet) glide beneath top/bottom bars
  useEffect(() => {
    const updateContrast = () => {
      const darkStartEl = document.getElementById('history') ?? document.getElementById('work');
      if (!darkStartEl) return;
      const rect = darkStartEl.getBoundingClientRect();
      setTopDark(rect.top <= 48);
      setBottomDark(rect.top <= window.innerHeight - 48);
    };

    updateContrast();
    window.addEventListener('scroll', updateContrast, { passive: true });
    window.addEventListener('resize', updateContrast, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateContrast);
      window.removeEventListener('resize', updateContrast);
    };
  }, []);

  const navLinks = [
    { href: '#top', label: t.home },
    { href: '#about', label: t.about },
    { href: '#history', label: t.history },
    { href: '#work', label: t.work },
  ];

  return (
    <>
      {/* Top-Left: Logo Mark Only at the Very Top of the Page (scrolls away cleanly, never overlaps lower sections) */}
      <a
        href="#top"
        aria-label="Oriol Babot Home"
        className="absolute top-6 left-6 z-50 transition-opacity duration-300 hover:opacity-70 md:top-9 md:left-10"
      >
        <img
          src="/images/logo.svg"
          alt="Oriol Babot — Chocolatier & Pastry Chef"
          className="h-11 w-auto md:h-14"
        />
      </a>

      {/* Top-Right: Minimal Vertical Stacked Menu (adapts cleanly from espresso on ecru to warm cream/gold on chocolate velvet) */}
      <nav
        aria-label="Primary"
        className="fixed top-6 right-6 z-50 flex flex-col items-end gap-1 md:top-9 md:right-10"
      >
        {navLinks.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className={`font-display text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors duration-500 ${
              topDark
                ? 'text-[#F1E6D4]/72 hover:text-[#E5B974]'
                : 'text-[#1A1613]/60 hover:text-[#966D31]'
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* Bottom-Left: Minimal Floating Social Stack (Desktop) */}
      <aside
        aria-label="Social links"
        className="fixed bottom-8 left-6 z-40 hidden flex-col items-center gap-5 md:left-10 md:flex"
      >
        <a
          href={SOCIAL_LINKS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className={`transition-all duration-500 hover:-translate-y-0.5 ${
            bottomDark
              ? 'text-[#F1E6D4]/68 hover:text-[#E5B974]'
              : 'text-[#1A1613]/55 hover:text-[#966D31]'
          }`}
        >
          <Instagram className="h-[17px] w-[17px]" strokeWidth={1.65} />
        </a>
        <a
          href={SOCIAL_LINKS.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          className={`transition-all duration-500 hover:-translate-y-0.5 ${
            bottomDark
              ? 'text-[#F1E6D4]/68 hover:text-[#E5B974]'
              : 'text-[#1A1613]/55 hover:text-[#966D31]'
          }`}
        >
          <Linkedin className="h-[17px] w-[17px]" strokeWidth={1.65} />
        </a>
        <a
          href={`mailto:${SOCIAL_LINKS.email}`}
          aria-label="Email"
          className={`transition-all duration-500 hover:-translate-y-0.5 ${
            bottomDark
              ? 'text-[#F1E6D4]/68 hover:text-[#E5B974]'
              : 'text-[#1A1613]/55 hover:text-[#966D31]'
          }`}
        >
          <Mail className="h-[17px] w-[17px]" strokeWidth={1.65} />
        </a>
      </aside>

      {/* Bottom-Right: Discreet Language Switcher (frosted readability on mobile, pure floating typography on desktop) */}
      <div
        role="group"
        aria-label="Language"
        className={`fixed right-5 bottom-6 z-40 flex items-center gap-2.5 rounded-full px-3 py-1.5 backdrop-blur-sm transition-colors duration-500 md:right-10 md:bottom-8 md:flex-col md:items-end md:gap-1 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none ${
          bottomDark
            ? 'border border-[#E5B974]/20 bg-[#1D130E]/80'
            : 'bg-[#EFEAE0]/80'
        }`}
      >
        {LANGS.map((item) => {
          const active = lang === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setLang(item.code)}
              className={`font-display text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors duration-500 ${
                bottomDark
                  ? active
                    ? 'text-[#E5B974]'
                    : 'text-[#F1E6D4]/48 hover:text-[#F1E6D4]'
                  : active
                    ? 'text-[#966D31]'
                    : 'text-[#1A1613]/40 hover:text-[#1A1613]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
