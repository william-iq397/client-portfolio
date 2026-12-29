import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { usePortfolio } from './PortfolioContext';

export function ContactPage() {
  const { homepageContent: home, siteSettings: settings } = usePortfolio();
  const reduced = useReducedMotion();
  const channels = [
    { label: 'Email', value: settings.email, href: settings.email ? 'mailto:' + settings.email : '' },
    { label: 'Phone', value: settings.phone, href: settings.phone ? 'tel:' + settings.phone : '' },
    { label: 'WhatsApp', value: settings.whatsapp, href: settings.whatsapp ? 'https://wa.me/' + settings.whatsapp.replace(/\D/g, '') : '' },
    { label: 'Instagram', href: settings.instagramUrl },
    { label: 'Behance', href: settings.behanceUrl },
    { label: 'LinkedIn', href: settings.linkedinUrl },
  ].filter(channel => channel.href);

  return <section className="min-h-[100dvh] bg-black text-[#f4f4f4] font-emergence flex items-center px-6 sm:px-12 py-24">
    <motion.div className="w-full max-w-4xl mx-auto"
      initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: .7, ease: [.22, 1, .36, 1] }}>
      <div className="mb-12 sm:mb-20">
        {home.contactKicker && <p className="text-sm tracking-[.15em] uppercase text-white/60 mb-4">{home.contactKicker}</p>}
        <h1 className="text-5xl sm:text-7xl font-light tracking-tight">{home.contactHeading || 'Contact'}</h1>
        {home.contactSubcopy && <p className="mt-6 max-w-xl text-lg font-light leading-relaxed text-white/75">{home.contactSubcopy}</p>}
        {home.contactAvailability && <p className="mt-4 text-sm text-white/65">{home.contactAvailability}</p>}
      </div>
      {channels.length > 0 && <div className="border-t border-white/25">
        {channels.map(channel => <a key={channel.label} href={channel.href}
          target={channel.href?.startsWith('https://') ? '_blank' : undefined}
          rel={channel.href?.startsWith('https://') ? 'noopener noreferrer' : undefined}
          className="group flex items-center justify-between gap-4 border-b border-white/25 py-5 text-lg sm:text-xl font-light hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-white">
          <span>{channel.label}{channel.value && <span className="block text-sm text-white/60 mt-1">{channel.value}</span>}</span>
          <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
        </a>)}
      </div>}
      {settings.location && <p className="mt-8 text-sm text-white/60">{settings.location}</p>}
    </motion.div>
  </section>;
}
