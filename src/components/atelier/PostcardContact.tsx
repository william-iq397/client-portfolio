import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Mail, Phone, Send } from 'lucide-react';
import { playStampThud, playNibScratch } from '../../lib/atelierAudio';
import { INK_EASE, InkUnderlineFlourish } from './AtelierPrimitives';
import type { HomepageContent, SiteSettings } from '../../types/portfolio';

interface PostcardContactProps {
  hp: HomepageContent;
  settings: SiteSettings;
  socialChannels: { label: string; url: string }[];
}

export const PostcardContact: React.FC<PostcardContactProps> = ({
  hp,
  settings,
  socialChannels,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [dispatched, setDispatched] = useState(false);

  const copyContactValue = async (field: 'email' | 'phone', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      playNibScratch();
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  const handleDispatch = () => {
    playStampThud();
    setDispatched(true);
    if (settings.email) {
      const label = settings.studioName || settings.designerName;
      const subject = encodeURIComponent(label ? `Project Inquiry — ${label}` : 'Project Inquiry');
      window.location.href = `mailto:${settings.email}?subject=${subject}`;
    }
  };

  const addressTitle = settings.studioName || settings.designerName || '';
  const postmarkYear = new Date().getFullYear();

  return (
    <section id="contact" className="relative py-20 md:py-28 atelier-drafting-grid">
      <div className="max-w-[1280px] mx-auto px-6 md:px-12">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto mb-14 md:mb-18">
          {hp.contactKicker && (
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#556B84] mb-3">
              {hp.contactKicker}
            </p>
          )}
          {hp.contactHeading && (
            <>
              <h2 className="font-serif-editorial italic text-4xl md:text-6xl font-medium text-[#162336] text-balance">
                {hp.contactHeading}
              </h2>
              <div className="flex justify-center mt-3">
                <InkUnderlineFlourish />
              </div>
            </>
          )}
          {hp.contactSubcopy && (
            <p className="mt-5 text-sm md:text-base text-[#4B5360] leading-relaxed">
              {hp.contactSubcopy}
            </p>
          )}
        </div>

        {/* Overlapping Torn Vellum Slip + Vintage Postcard Composition */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left: Torn-edge vellum slip pinned with a brass pushpin */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20, rotate: -2.6 }}
            whileInView={{ opacity: 1, y: 0, rotate: -1.6 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.72, ease: INK_EASE }}
            className="lg:col-span-5 relative z-10 lg:-mr-6"
          >
            <span
              aria-hidden="true"
              className="atelier-brass-pin absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-4 h-4 rounded-full"
            />
            <div className="atelier-torn-edge bg-[#F8F1E3] px-7 py-9 md:px-9 md:py-11 shadow-[0_18px_38px_-14px_rgba(22,35,54,0.3)] space-y-6">
              {settings.email && (
                <div className="space-y-2 pb-5 border-b border-[#162336]/12">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#556B84]">
                      <Mail className="w-3.5 h-3.5" />
                      Email
                    </span>
                    <button
                      type="button"
                      onClick={() => copyContactValue('email', settings.email)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#5C4E3E] hover:text-[#162336] transition-colors cursor-pointer"
                    >
                      {copiedField === 'email' ? (
                        <>
                          <Check className="w-3 h-3 text-[#243854]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={`mailto:${settings.email}`}
                    className="block font-serif-editorial text-xl md:text-2xl text-[#162336] hover:text-[#7E2A2B] transition-colors break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              )}

              {settings.phone && (
                <div className="space-y-2 pb-5 border-b border-[#162336]/12">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#556B84]">
                      <Phone className="w-3.5 h-3.5" />
                      Telephone
                    </span>
                    <button
                      type="button"
                      onClick={() => copyContactValue('phone', settings.phone || '')}
                      className="inline-flex items-center gap-1 text-[11px] text-[#5C4E3E] hover:text-[#162336] transition-colors cursor-pointer"
                    >
                      {copiedField === 'phone' ? (
                        <>
                          <Check className="w-3 h-3 text-[#243854]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={`tel:${settings.phone.replace(/[^0-9+]/g, '')}`}
                    className="block font-mono-tabular text-base text-[#162336] hover:text-[#7E2A2B] transition-colors"
                  >
                    {settings.phone}
                  </a>
                </div>
              )}

              {settings.whatsapp && (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono-tabular text-[11px] uppercase tracking-wider text-[#556B84] mb-1">
                      WhatsApp
                    </span>
                    <a
                      href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-tabular text-sm text-[#162336] hover:text-[#7E2A2B] transition-colors"
                    >
                      {settings.whatsapp}
                    </a>
                  </div>
                  <a
                    href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#162336] border-b border-[#162336]/40 pb-0.5 hover:border-[#7E2A2B] hover:text-[#7E2A2B] transition-colors"
                  >
                    <span>Message</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {hp.contactAvailability && (
                <p className="pt-2 font-mono-tabular text-[11px] text-[#6C6255]">
                  {hp.contactAvailability}
                </p>
              )}
            </div>
          </motion.div>

          {/* Right: Vintage Ruled Postcard with Postage Stamp & Postmark */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24, rotate: 1.8 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0.9 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.78, delay: 0.1, ease: INK_EASE }}
            className="lg:col-span-7 relative"
          >
            <div className="atelier-postcard relative p-7 md:p-11 overflow-hidden">
              {/* Engraved Postcard Header & Postage Stamp */}
              <div className="flex items-start justify-between gap-4 mb-8">
                <div>
                  {addressTitle && (
                    <p className="font-serif-editorial italic text-2xl md:text-3xl text-[#162336] mt-1">
                      {addressTitle}
                    </p>
                  )}
                </div>

                {/* Engraved Stamp + Wavy Postmark */}
                <div className="relative flex items-center shrink-0">
                  <svg
                    width="96"
                    height="56"
                    viewBox="0 0 96 56"
                    fill="none"
                    aria-hidden="true"
                    className="hidden sm:block -mr-8 opacity-45 pointer-events-none"
                  >
                    <circle cx="28" cy="28" r="22" stroke="#1E324B" strokeWidth="1.2" />
                    <circle cx="28" cy="28" r="16" stroke="#1E324B" strokeWidth="0.8" />
                    <text
                      x="28"
                      y="31"
                      textAnchor="middle"
                      fill="#1E324B"
                      fontSize="8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {postmarkYear}
                    </text>
                    <path d="M52 20 Q62 15 72 20 T92 20" stroke="#1E324B" strokeWidth="1" />
                    <path d="M52 28 Q62 23 72 28 T92 28" stroke="#1E324B" strokeWidth="1" />
                    <path d="M52 36 Q62 31 72 36 T92 36" stroke="#1E324B" strokeWidth="1" />
                  </svg>

                  <div className="w-[68px] h-[82px] border-2 border-dashed border-[#5C4E3E]/45 p-1 bg-[#FAF6EE]/80 rotate-[2deg]">
                    <div className="w-full h-full bg-[#243854]/90 text-[#FBF6EC] flex flex-col items-center justify-center p-1 text-center">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path
                          d="M12 2L18 14L14.5 21H9.5L6 14L12 2Z"
                          stroke="#FBF6EC"
                          strokeWidth="1.2"
                        />
                        <line x1="12" y1="2" x2="12" y2="12" stroke="#FBF6EC" strokeWidth="1" />
                        <circle cx="12" cy="13" r="1.4" fill="#FBF6EC" />
                      </svg>
                      <span className="font-mono-tabular text-[8px] tracking-widest mt-1 opacity-85">
                        INK
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ruled Postcard Split */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-6 items-start">
                <div className="md:col-span-6 space-y-5">
                  {hp.contactSubcopy && (
                    <p className="font-serif-editorial text-lg text-[#162336]/90 leading-relaxed">
                      {hp.contactSubcopy}
                    </p>
                  )}

                  {settings.email && (
                    <button
                      type="button"
                      onClick={handleDispatch}
                      className="inline-flex items-center gap-2.5 px-6 py-3 text-xs font-medium tracking-wide bg-[#162336] text-[#FBF6EC] hover:bg-[#7E2A2B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Stamp & Send Note</span>
                    </button>
                  )}
                </div>

                {/* Vertical ruled address lines */}
                <div className="md:col-span-6 md:border-l md:border-[#5C4E3E]/25 md:pl-7 space-y-4">
                  {addressTitle && (
                    <div className="border-b border-[#5C4E3E]/28 pb-1.5">
                      <span className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#6C6255]">
                        To
                      </span>
                      <span className="font-serif-editorial text-lg text-[#162336]">
                        {addressTitle}
                      </span>
                    </div>
                  )}
                  {settings.location && (
                    <div className="border-b border-[#5C4E3E]/28 pb-1.5">
                      <span className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#6C6255]">
                        Studio
                      </span>
                      <span className="font-serif-editorial text-lg text-[#162336]">
                        {settings.location}
                      </span>
                    </div>
                  )}
                  {socialChannels.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-4">
                      {socialChannels.map((ch) => (
                        <a
                          key={ch.label}
                          href={ch.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#243854] hover:text-[#7E2A2B] border-b border-[#243854]/30 hover:border-[#7E2A2B] pb-0.5 transition-colors"
                        >
                          <span>{ch.label}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Crimson DISPATCHED rubber stamp animated onto the corner when clicked */}
              {dispatched && (
                <motion.div
                  initial={prefersReducedMotion ? false : { scale: 1.8, opacity: 0, rotate: -18 }}
                  animate={{ scale: 1, opacity: 0.9, rotate: -11 }}
                  transition={{ duration: 0.35, ease: INK_EASE }}
                  className="atelier-stamp absolute bottom-5 right-6 px-4 py-1.5 border-2 border-[#7E2A2B] text-[#7E2A2B] font-mono-tabular text-[11px] font-medium tracking-[0.22em] uppercase pointer-events-none select-none"
                >
                  Dispatched
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
