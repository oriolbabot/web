import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, ChevronUp, X } from 'lucide-react';
import { Lang } from '../data/content';

interface TurronFlavor {
  id: string;
  number: string;
  name: string;
  topLine: string;
  bottomLine?: string;
  subtitle: string;
  notes: string;
  image: string;
  accent: string;
}

interface TurronsCopy {
  backLabel: string;
  collectionTag: string;
  metaSeries: string;
  metaCraft: string;
  swipeHint: string;
  flavors: TurronFlavor[];
}

const TURRONS_COPY: Record<Lang, TurronsCopy> = {
  en: {
    backLabel: 'BACK',
    collectionTag: 'OB² TURRONS · 2026',
    metaSeries: 'OB² COLLECTION',
    metaCraft: 'VALRHONA',
    swipeHint: 'SWIPE UP TO CLOSE',
    flavors: [
      {
        id: 'rom-panses',
        number: '01',
        name: 'Rum & Raisins',
        topLine: 'RUM &',
        bottomLine: 'RAISINS',
        subtitle: 'AGED RUM · MACERATED RAISINS · DARK CHOCOLATE',
        notes:
          'VELVETY DARK CHOCOLATE GANACHE INFUSED WITH AGED DARK RUM AND PLUMP MACERATED RAISINS, CROWNED WITH A HAND-PIPED IRIDESCENT RIBBON.',
        image: '/images/turrons-2026/rom-panses-1.jpg?v=3',
        accent: '#C4AEE2',
      },
      {
        id: 'whisky-fumat',
        number: '02',
        name: 'Smoked Whisky',
        topLine: 'SMOKED',
        bottomLine: 'WHISKY',
        subtitle: 'PEATED WHISKY · INTENSE GANACHE · OB² COPPER SEAL',
        notes:
          'DEEP SINGLE-ORIGIN DARK CHOCOLATE LAYERED WITH SMOKY PEATED WHISKY NOTES, FINISHED WITH A HAND-BRUSHED COPPER STROKE AND THE OB² SEAL.',
        image: '/images/turrons-2026/whisky-fumat-1.jpg?v=3',
        accent: '#DF9458',
      },
      {
        id: 'extracruixent',
        number: '03',
        name: 'Extra Crunchy',
        topLine: 'EXTRA',
        bottomLine: 'CRUNCHY',
        subtitle: 'HAZELNUT PRALINÉ · FEUILLETINE · GUANAJA 70%',
        notes:
          'ARTISANAL ROASTED HAZELNUT PRALINÉ FOLDED WITH HOMEMADE FEUILLETINE, PUFFED RICE AND GUANAJA 70% GANACHE, TOPPED WITH GILDED CRUNCH CLUSTERS.',
        image: '/images/turrons-2026/extracruixent-1.jpg?v=3',
        accent: '#E6BE73',
      },
      {
        id: 'taronja-cointreau',
        number: '04',
        name: 'Orange & Cointreau',
        topLine: 'ORANGE',
        bottomLine: 'COINTREAU',
        subtitle: 'MILK CHOCOLATE · CANDIED ORANGE · COINTREAU',
        notes:
          'SILKY MILK CHOCOLATE GANACHE PERFUMED WITH COINTREAU AND MEDITERRANEAN CANDIED ORANGE PEEL, ADORNED WITH CHOCOLATE-DIPPED ORANGETTES.',
        image: '/images/turrons-2026/taronja-cointreau-1.jpg?v=3',
        accent: '#E99F45',
      },
      {
        id: 'llimona-tonka',
        number: '05',
        name: 'Lemon, Tonka & Amaretto',
        topLine: 'LEMON TONKA',
        bottomLine: 'AMARETTO',
        subtitle: 'FRESH LEMON · ROASTED TONKA BEAN · AMARETTO',
        notes:
          'BRIGHT MEDITERRANEAN LEMON AND TOASTED TONKA BEAN LAYERED OVER WARM AMARETTO GANACHE INSIDE A CRISP DARK CHOCOLATE SHELL.',
        image: '/images/turrons-2026/llimona-tonka-1.jpg?v=3',
        accent: '#E3C972',
      },
    ],
  },
  cat: {
    backLabel: 'TORNAR',
    collectionTag: 'OB² TURRONS · 2026',
    metaSeries: 'COL·LECCIÓ OB²',
    metaCraft: 'VALRHONA',
    swipeHint: 'LLISCA AMUNT PER TANCAR',
    flavors: [
      {
        id: 'rom-panses',
        number: '01',
        name: 'Rom i Panses',
        topLine: 'ROM I',
        bottomLine: 'PANSES',
        subtitle: 'ROM ANYENC · PANSES MACERADES · XOCOLATA NEGRA',
        notes:
          'GANACHE SEDOSA DE XOCOLATA NEGRA INFUSIONADA AMB ROM ANYENC I PANSES MACERADES, CORONADA AMB UNA ONA PERLADA FETA A MÀ.',
        image: '/images/turrons-2026/rom-panses-1.jpg?v=3',
        accent: '#C4AEE2',
      },
      {
        id: 'whisky-fumat',
        number: '02',
        name: 'Whisky Fumat',
        topLine: 'WHISKY',
        bottomLine: 'FUMAT',
        subtitle: 'WHISKY FUMAT · GANACHE INTENSA · SEGELL COURE OB²',
        notes:
          'XOCOLATA NEGRA PROFUNDA AMB MATISOS FUMATS DE WHISKY ENVELLIT, ACABADA AMB UNA PINZELLADA DE COURE A MÀ I EL SEGELL OB².',
        image: '/images/turrons-2026/whisky-fumat-1.jpg?v=3',
        accent: '#DF9458',
      },
      {
        id: 'extracruixent',
        number: '03',
        name: 'Extracruixent',
        topLine: 'EXTRA',
        bottomLine: 'CRUIXENT',
        subtitle: 'PRALINÉ D’AVELLANES · FEUILLETINE · GUANAJA 70%',
        notes:
          'PRALINÉ ARTESANAL D’AVELLANES TORRADES AMB FEUILLETINE CASOLÀ, ARRÒS INFLAT I GANACHE GUANAJA 70% VALRHONA, CORONAT AMB ROQUES DAURADES.',
        image: '/images/turrons-2026/extracruixent-1.jpg?v=3',
        accent: '#E6BE73',
      },
      {
        id: 'taronja-cointreau',
        number: '04',
        name: 'Taronja amb Cointreau',
        topLine: 'TARONJA',
        bottomLine: 'COINTREAU',
        subtitle: 'XOCOLATA AMB LLET · TARONJA CONFITADA · COINTREAU',
        notes:
          'GANACHE CREMOSA DE XOCOLATA AMB LLET PERFUMADA AMB COINTREAU I PELL DE TARONJA CONFITADA, DECORADA AMB ORANGETTES BANYADES EN XOCOLATA.',
        image: '/images/turrons-2026/taronja-cointreau-1.jpg?v=3',
        accent: '#E99F45',
      },
      {
        id: 'llimona-tonka',
        number: '05',
        name: 'Llimona, Fava Tonka i Amaretto',
        topLine: 'LLIMONA TONKA',
        bottomLine: 'AMARETTO',
        subtitle: 'LLIMONA FRESCA · FAVA TONKA · AMARETTO',
        notes:
          'FRESCOR CÍTRICA DE LLIMONA I AROMA CÀLIDA DE FAVA TONKA SOBRE UNA GANACHE D’AMARETTO DINS UNA FINA COBERTURA NEGRA AMB ROQUES CRUIXENTS.',
        image: '/images/turrons-2026/llimona-tonka-1.jpg?v=3',
        accent: '#E3C972',
      },
    ],
  },
  es: {
    backLabel: 'VOLVER',
    collectionTag: 'OB² TURRONES · 2026',
    metaSeries: 'COLECCIÓN OB²',
    metaCraft: 'VALRHONA',
    swipeHint: 'DESLIZA ARRIBA PARA CERRAR',
    flavors: [
      {
        id: 'rom-panses',
        number: '01',
        name: 'Ron y Pasas',
        topLine: 'RON Y',
        bottomLine: 'PASAS',
        subtitle: 'RON AÑEJO · PASAS MACERADAS · CHOCOLATE NEGRO',
        notes:
          'GANACHE SEDOSA DE CHOCOLATE NEGRO INFUSIONADA CON RON AÑEJO Y PASAS MACERADAS, CORONADA CON UNA ONDA PERLADA ARTESANAL.',
        image: '/images/turrons-2026/rom-panses-1.jpg?v=3',
        accent: '#C4AEE2',
      },
      {
        id: 'whisky-fumat',
        number: '02',
        name: 'Whisky Ahumado',
        topLine: 'WHISKY',
        bottomLine: 'AHUMADO',
        subtitle: 'WHISKY AHUMADO · GANACHE INTENSA · SELLO COBRE OB²',
        notes:
          'CHOCOLATE NEGRO PROFUNDO CON MATICES AHUMADOS DE WHISKY ENVEJECIDO, ACABADO CON UNA PINCELADA COBRIZA A MANO Y EL SELLO OB².',
        image: '/images/turrons-2026/whisky-fumat-1.jpg?v=3',
        accent: '#DF9458',
      },
      {
        id: 'extracruixent',
        number: '03',
        name: 'Extracrujiente',
        topLine: 'EXTRA',
        bottomLine: 'CRUJIENTE',
        subtitle: 'PRALINÉ DE AVELLANAS · FEUILLETINE · GUANAJA 70%',
        notes:
          'PRALINÉ ARTESANAL DE AVELLANAS TOSTADAS CON FEUILLETINE CASERO, ARROZ HINCHADO Y GANACHE GUANAJA 70% VALRHONA, CORONADO CON ROCAS DORADAS.',
        image: '/images/turrons-2026/extracruixent-1.jpg?v=3',
        accent: '#E6BE73',
      },
      {
        id: 'taronja-cointreau',
        number: '04',
        name: 'Naranja con Cointreau',
        topLine: 'NARANJA',
        bottomLine: 'COINTREAU',
        subtitle: 'CHOCOLATE CON LECHE · NARANJA CONFITADA · COINTREAU',
        notes:
          'GANACHE CREMOSA DE CHOCOLATE CON LECHE PERFUMADA CON COINTREAU Y PIEL DE NARANJA CONFITADA, DECORADA CON ORANGETTES BAÑADAS EN CHOCOLATE.',
        image: '/images/turrons-2026/taronja-cointreau-1.jpg?v=3',
        accent: '#E99F45',
      },
      {
        id: 'llimona-tonka',
        number: '05',
        name: 'Limón, Haba Tonka y Amaretto',
        topLine: 'LIMÓN TONKA',
        bottomLine: 'AMARETTO',
        subtitle: 'LIMÓN FRESCO · HABA TONKA · AMARETTO',
        notes:
          'FRESCURA CÍTRICA DE LIMÓN Y NOTAS CÁLIDAS DE HABA TONKA SOBRE GANACHE DE AMARETTO BAJO UNA FINA COBERTURA NEGRA CON ROCAS CRUJIENTES.',
        image: '/images/turrons-2026/llimona-tonka-1.jpg?v=3',
        accent: '#E3C972',
      },
    ],
  },
  fr: {
    backLabel: 'RETOUR',
    collectionTag: 'OB² TURRONS · 2026',
    metaSeries: 'COLLECTION OB²',
    metaCraft: 'VALRHONA',
    swipeHint: 'GLISSER VERS LE HAUT POUR FERMER',
    flavors: [
      {
        id: 'rom-panses',
        number: '01',
        name: 'Rhum & Raisins',
        topLine: 'RHUM &',
        bottomLine: 'RAISINS',
        subtitle: 'RHUM AMBRÉ · RAISINS MACÉRÉS · CHOCOLAT NOIR',
        notes:
          'GANACHE VELOUTÉE AU CHOCOLAT NOIR INFUSÉE AU RHUM AMBRÉ ET RAISINS MACÉRÉS, COURONNÉE D’UN RUBAN IRISÉ DRESSÉ À LA MAIN.',
        image: '/images/turrons-2026/rom-panses-1.jpg?v=3',
        accent: '#C4AEE2',
      },
      {
        id: 'whisky-fumat',
        number: '02',
        name: 'Whisky Fumé',
        topLine: 'WHISKY',
        bottomLine: 'FUMÉ',
        subtitle: 'WHISKY TOURBÉ · GANACHE INTENSE · SCEAU CUIVRE OB²',
        notes:
          'CHOCOLAT NOIR PROFOND AUX NOTES FUMÉES DE WHISKY TOURBÉ, SIGNÉ D’UN COUP DE PINCEAU CUIVRÉ ET DU SCEAU OB².',
        image: '/images/turrons-2026/whisky-fumat-1.jpg?v=3',
        accent: '#DF9458',
      },
      {
        id: 'extracruixent',
        number: '03',
        name: 'Extra Croustillant',
        topLine: 'EXTRA',
        bottomLine: 'CROUSTILLANT',
        subtitle: 'PRALINÉ NOISETTE · FEUILLETINE · GUANAJA 70%',
        notes:
          'PRALINÉ ARTISANAL AUX NOISETTES TORRÉFIÉES, FEUILLETINE MAISON, RIZ SOUFFLÉ ET GANACHE GUANAJA 70% VALRHONA, PARÉ D’ÉCLATS DORÉS.',
        image: '/images/turrons-2026/extracruixent-1.jpg?v=3',
        accent: '#E6BE73',
      },
      {
        id: 'taronja-cointreau',
        number: '04',
        name: 'Orange & Cointreau',
        topLine: 'ORANGE',
        bottomLine: 'COINTREAU',
        subtitle: 'CHOCOLAT AU LAIT · ORANGE CONFITE · COINTREAU',
        notes:
          'GANACHE SOYEUSE AU CHOCOLAT AU LAIT PARFUMÉE AU COINTREAU ET ÉCORCES D’ORANGE CONFITES, ORNÉE D’ORANGETTES ENROBÉES DE CHOCOLAT.',
        image: '/images/turrons-2026/taronja-cointreau-1.jpg?v=3',
        accent: '#E99F45',
      },
      {
        id: 'llimona-tonka',
        number: '05',
        name: 'Citron, Fève Tonka & Amaretto',
        topLine: 'CITRON TONKA',
        bottomLine: 'AMARETTO',
        subtitle: 'CITRON FRAIS · FÈVE TONKA · AMARETTO',
        notes:
          'ÉCLAT D’AGRUME ET CHALEUR DE LA FÈVE TONKA SUR UNE GANACHE À L’AMARETTO, ENROBÉE D’UNE FINE COQUE NOIRE AUX ÉCLATS CROUSTILLANTS.',
        image: '/images/turrons-2026/llimona-tonka-1.jpg?v=3',
        accent: '#E3C972',
      },
    ],
  },
};

interface Turrons2026ShowcaseProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
}

export function Turrons2026Showcase({ open, lang, onClose }: Turrons2026ShowcaseProps) {
  const copy = TURRONS_COPY[lang];
  const flavors = copy.flavors;
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (open) {
      setActiveIdx(0);
      setDirection(1);
      setLightbox(null);
    }
  }, [open]);

  const goTo = (nextIdx: number, dir?: number) => {
    const wrapped = (nextIdx + flavors.length) % flavors.length;
    setDirection(dir ?? (wrapped >= activeIdx ? 1 : -1));
    setActiveIdx(wrapped);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (lightbox) setLightbox(null);
        else onClose();
      } else if (!lightbox && e.key === 'ArrowRight') {
        e.stopPropagation();
        goTo(activeIdx + 1, 1);
      } else if (!lightbox && e.key === 'ArrowLeft') {
        e.stopPropagation();
        goTo(activeIdx - 1, -1);
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [open, lightbox, activeIdx, onClose]);

  const active = flavors[activeIdx];
  const prevFlavor = flavors[(activeIdx - 1 + flavors.length) % flavors.length];
  const nextFlavor = flavors[(activeIdx + 1) % flavors.length];

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      if (dx < 0) goTo(activeIdx + 1, 1);
      else goTo(activeIdx - 1, -1);
    } else if (dy < -70 && Math.abs(dy) > Math.abs(dx) * 1.3) {
      onClose();
    }
  };

  const renderSpacedLine = (text: string) =>
    text.split('').map((ch, idx) => (
      <span key={`${ch}-${idx}`} className={ch === ' ' ? 'inline-block w-[0.3em]' : ''}>
        {ch}
      </span>
    ));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="OB² Turrons 2026 Collection"
          data-cursor="native"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          onTouchStart={handleTouchStart}
          onTouchMove={(e) => e.stopPropagation()}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-[115] flex h-[100dvh] w-screen flex-col justify-between overflow-hidden bg-[#130D0A] text-[#F4ECE3]"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 72% 52% at 50% 48%, rgba(84, 54, 37, 0.32) 0%, rgba(19, 13, 10, 0) 75%)',
          }}
        >
          {/* TOP CHROME: Back + Oriol Babot (left) · 5-Tick Ruler with 01 [ ] 05 (center) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-30 flex items-start justify-between px-5 pt-5 md:px-10 md:pt-7"
          >
            <div className="flex flex-col items-start gap-2">
              <button
                type="button"
                onClick={onClose}
                style={{ color: active.accent }}
                className="inline-flex cursor-pointer items-center gap-1.5 font-display text-[10px] font-semibold tracking-[0.24em] uppercase transition-opacity hover:opacity-75"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{copy.backLabel}</span>
              </button>
              <div className="hidden text-left font-display text-[9px] font-semibold tracking-[0.24em] uppercase opacity-65 sm:block">
                <p>{copy.collectionTag}</p>
              </div>
            </div>

            {/* Centered 5-Flavor Tick Indicator (matching ArchiveShowcase modal!) */}
            <div className="flex items-center gap-2.5 pt-0.5 md:gap-3">
              <span
                style={{ color: active.accent }}
                className="font-display text-[10.5px] font-semibold tracking-[0.18em]"
              >
                {active.number}
              </span>
              <div className="flex items-center gap-2">
                {flavors.map((f, idx) => {
                  const isCurrent = idx === activeIdx;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => goTo(idx)}
                      aria-label={f.name}
                      className="flex h-5 cursor-pointer items-center px-0.5"
                    >
                      <span
                        style={{
                          backgroundColor: isCurrent ? active.accent : 'rgba(244, 236, 227, 0.28)',
                          width: isCurrent ? '22px' : '2px',
                          height: isCurrent ? '12px' : '11px',
                        }}
                        className={`block transition-all duration-300 ${
                          isCurrent ? 'border bg-transparent' : ''
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="font-display text-[10.5px] font-semibold tracking-[0.18em] text-[#F4ECE3]/55">
                0{flavors.length}
              </span>
            </div>

            <div className="w-16 md:w-28" />
          </div>

          {/* METADATA ROW ABOVE PHOTO (+ KEY VALUE Aristide style) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-20 mx-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pt-2 text-center font-display text-[9.5px] font-medium tracking-[0.2em] uppercase md:gap-x-8 md:text-[10.5px]"
          >
            <span className="inline-flex items-baseline gap-1.5">
              <span style={{ color: active.accent }} className="opacity-80">
                + {copy.metaSeries}
              </span>
              <span className="opacity-95">2026</span>
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <span style={{ color: active.accent }} className="opacity-80">
                + CRAFT
              </span>
              <span className="opacity-95">{copy.metaCraft}</span>
            </span>
          </div>

          {/* CENTER STAGE: Left/Right Desktop Peeks + Natural-Ratio Photo + Giant Top/Bottom Spaced Headlines */}
          <div className="relative flex flex-1 items-center justify-center px-4 md:px-0">
            {/* Desktop Left Peek */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIdx - 1, -1);
              }}
              aria-label={`Previous: ${prevFlavor.name}`}
              className="group absolute top-1/2 left-0 hidden h-[44vh] w-[9vw] -translate-y-1/2 cursor-pointer overflow-hidden opacity-40 transition-all duration-500 hover:w-[11vw] hover:opacity-80 lg:block"
            >
              <img
                src={prevFlavor.image}
                alt={prevFlavor.name}
                className="h-full w-full object-cover grayscale"
              />
            </button>

            {/* Desktop Right Peek */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIdx + 1, 1);
              }}
              aria-label={`Next: ${nextFlavor.name}`}
              className="group absolute top-1/2 right-0 hidden h-[44vh] w-[9vw] -translate-y-1/2 cursor-pointer overflow-hidden opacity-40 transition-all duration-500 hover:w-[11vw] hover:opacity-80 lg:block"
            >
              <img
                src={nextFlavor.image}
                alt={nextFlavor.name}
                className="h-full w-full object-cover grayscale"
              />
            </button>

            {/* Subtle Left/Right Mobile & Tablet Arrows */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIdx - 1, -1);
              }}
              aria-label="Previous turrón"
              className="absolute top-1/2 left-2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/75 backdrop-blur-sm transition-colors hover:border-[#E5B974] hover:text-[#E5B974] lg:hidden"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIdx + 1, 1);
              }}
              aria-label="Next turrón"
              className="absolute top-1/2 right-2 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/75 backdrop-blur-sm transition-colors hover:border-[#E5B974] hover:text-[#E5B974] lg:hidden"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Animated Horizontal Slide */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={active.id}
                custom={direction}
                initial={{ opacity: 0, x: direction * 46 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -46 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative my-8 flex items-center justify-center"
              >
                <button
                  type="button"
                  onClick={() => setLightbox({ src: active.image, title: active.name })}
                  aria-label={active.name}
                  className="group relative cursor-zoom-in overflow-hidden bg-[#1A110C] shadow-[0_30px_90px_rgba(0,0,0,0.65)]"
                >
                  <img
                    src={active.image}
                    alt={active.name}
                    className="block max-h-[58dvh] w-auto max-w-[86vw] object-contain transition-transform duration-700 ease-out group-hover:scale-[1.03] md:max-h-[66vh] md:max-w-[58vw]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/14 via-transparent to-black/20"
                  />
                </button>

                {/* TOP-EDGE CONDENSED HEADLINE */}
                <div className="pointer-events-none absolute inset-x-[-8%] top-0 z-20 -translate-y-[58%] text-center select-none md:inset-x-[-14%] md:-translate-y-[52%]">
                  <h2
                    aria-label={active.name}
                    style={{ color: active.accent }}
                    className={`font-condensed w-full font-extrabold leading-[0.82] uppercase drop-shadow-[0_6px_24px_rgba(12,8,6,0.55)] ${
                      active.topLine.length > 10
                        ? 'text-[clamp(2.4rem,10.8vw,4.6rem)] md:text-[clamp(3.6rem,5.4vw,5.4rem)]'
                        : 'text-[clamp(3.4rem,14.5vw,5.6rem)] md:text-[clamp(4.4rem,6.6vw,6.6rem)]'
                    }`}
                  >
                    <span className="flex w-full justify-between px-1 sm:px-3">
                      {renderSpacedLine(active.topLine)}
                    </span>
                  </h2>
                </div>

                {/* BOTTOM-EDGE CONDENSED HEADLINE */}
                {active.bottomLine && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[-8%] bottom-0 z-20 translate-y-[58%] text-center select-none md:inset-x-[-14%] md:translate-y-[52%]"
                  >
                    <div
                      style={{ color: active.accent }}
                      className={`font-condensed w-full font-extrabold leading-[0.82] uppercase drop-shadow-[0_6px_24px_rgba(12,8,6,0.55)] ${
                        active.bottomLine.length > 10
                          ? 'text-[clamp(2.4rem,10.8vw,4.6rem)] md:text-[clamp(3.6rem,5.4vw,5.4rem)]'
                          : 'text-[clamp(3.4rem,14.5vw,5.6rem)] md:text-[clamp(4.4rem,6.6vw,6.6rem)]'
                      }`}
                    >
                      <span className="flex w-full justify-between px-1 sm:px-3">
                        {renderSpacedLine(active.bottomLine)}
                      </span>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Swipe Up Cue Only (clean focus on large photo & title) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-20 mx-auto flex w-full max-w-[700px] flex-col items-center px-6 pb-6 text-center md:pb-8"
          >
            <button
              type="button"
              onClick={onClose}
              style={{ color: active.accent }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-display text-[9.5px] font-semibold tracking-[0.26em] uppercase opacity-75 transition-opacity hover:opacity-100"
            >
              <ChevronUp className="h-3.5 w-3.5" />
              <span>{copy.swipeHint}</span>
            </button>
          </div>

          {/* Fullscreen Image Lightbox */}
          <AnimatePresence>
            {lightbox && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setLightbox(null);
                }}
                className="fixed inset-0 z-[130] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md md:p-10"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox(null);
                  }}
                  aria-label="Close image"
                  className="absolute top-5 right-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/60 text-white transition-colors hover:border-[#E5B974] hover:text-[#E5B974]"
                >
                  <X className="h-4 w-4" />
                </button>
                <img
                  src={lightbox.src}
                  alt={lightbox.title}
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[88dvh] max-w-[92vw] object-contain shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
