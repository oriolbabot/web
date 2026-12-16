import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { SOCIAL_LINKS, TranslationContent } from '../data/content';

interface ManifestoAndFooterProps {
  manifesto: TranslationContent['manifesto'];
  contact: TranslationContent['contact'];
}

export function ManifestoAndFooter({ manifesto, contact }: ManifestoAndFooterProps) {
  const [bcnTime, setBcnTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/Madrid',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date());
        setBcnTime(formatted);
      } catch {
        setBcnTime('');
      }
    };
    updateClock();
    const id = setInterval(updateClock, 30000);
    return () => clearInterval(id);
  }, []);

  const connectRows = [
    {
      label: contact.instagramLabel,
      value: SOCIAL_LINKS.instagramHandle,
      href: SOCIAL_LINKS.instagram,
      external: true,
    },
    {
      label: contact.linkedinLabel,
      value: 'Oriol Babot',
      href: SOCIAL_LINKS.linkedin,
      external: true,
    },
    {
      label: contact.emailLabel,
      value: SOCIAL_LINKS.email,
      href: `mailto:${SOCIAL_LINKS.email}`,
      external: false,
    },
  ];

  return (
    <>
      {/* Full-Bleed Dark Cacao Manifesto Anchor */}
      <section className="relative overflow-hidden bg-[#1A1613] py-28 text-[#EFEAE0] md:py-40">
        <div className="relative mx-auto max-w-[1160px] px-6 text-center md:px-16">
          <span className="font-display text-[10px] font-semibold tracking-[0.34em] uppercase text-[#B54A28]">
            {manifesto.eyebrow}
          </span>
          <motion.blockquote
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 font-display text-[clamp(2.2rem,5.4vw,5rem)] font-bold leading-[0.98] tracking-[-0.035em] uppercase text-[#EFEAE0]"
          >
            {manifesto.quote}
          </motion.blockquote>
          <p className="mt-8 font-display text-[11px] font-medium tracking-[0.26em] uppercase text-[#EFEAE0]/55">
            — {manifesto.attribution}
          </p>
        </div>
      </section>

      {/* Raw Ecru Contact Footer */}
      <footer
        id="contact"
        className="relative border-t border-[#1A1613]/10 bg-[#EFEAE0] pt-28 pb-16 md:pt-36 md:pb-14"
      >
        <div className="mx-auto max-w-[1260px] px-6 md:px-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="mb-6 font-display text-[11px] font-semibold tracking-[0.32em] uppercase text-[#72675D]">
                {contact.eyebrow}
              </p>
              <h2 className="font-display text-[clamp(2.3rem,5vw,4.5rem)] font-bold leading-[0.96] tracking-[-0.035em] text-[#1A1613]">
                {contact.headline}
              </h2>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-[#52483F]">
                {contact.subtitle}
              </p>
            </div>

            <div className="flex flex-col items-start lg:col-span-5 lg:items-end lg:text-right">
              <img
                src="/images/logo.png"
                alt="Oriol Babot — Chocolatier & Pastry Chef"
                className="h-14 w-auto md:h-16"
              />
              <p className="mt-4 text-xs font-medium tracking-[0.14em] uppercase text-[#72675D]">
                {contact.availability}
              </p>
            </div>
          </div>

          {/* Interactive Big Connect Rows */}
          <div className="mt-16 border-t border-[#1A1613]/14">
            {connectRows.map((row) => (
              <a
                key={row.label}
                href={row.href}
                target={row.external ? '_blank' : undefined}
                rel={row.external ? 'noopener noreferrer' : undefined}
                className="group relative flex flex-col justify-between gap-2 overflow-hidden border-b border-[#1A1613]/14 px-3 py-6 transition-colors duration-300 hover:bg-[#B54A28] sm:flex-row sm:items-center md:px-6 md:py-7"
              >
                <span className="font-display text-[11px] font-semibold tracking-[0.24em] uppercase text-[#72675D] transition-colors duration-300 group-hover:text-[#EFEAE0]/80">
                  {row.label}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#1A1613] transition-colors duration-300 group-hover:text-[#EFEAE0] md:text-3xl">
                    {row.value}
                  </span>
                  <ArrowUpRight className="h-5 w-5 text-[#B54A28] transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[#EFEAE0]" />
                </div>
              </a>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 font-display text-[11px] font-medium tracking-[0.16em] uppercase text-[#72675D] sm:flex-row sm:items-center">
            <span>{contact.footerNote}</span>
            {bcnTime && (
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B54A28]" />
                {contact.localTimeLabel} · {bcnTime} CET
              </span>
            )}
          </div>
        </div>
      </footer>
    </>
  );
}
