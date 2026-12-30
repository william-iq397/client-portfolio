import { ArrowUpRight } from 'lucide-react';
import { usePortfolio } from './PortfolioContext';

export function AboutContactSection() {
  const { homepageContent: home, siteSettings: settings } = usePortfolio();
  const channels = [
    { label: 'Email', value: settings.email, href: settings.email ? 'mailto:' + settings.email : '' },
    { label: 'Phone', value: settings.phone, href: settings.phone ? 'tel:' + settings.phone : '' },
    { label: 'WhatsApp', value: settings.whatsapp, href: settings.whatsapp ? 'https://wa.me/' + settings.whatsapp.replace(/\D/g, '') : '' },
    { label: 'Instagram', href: settings.instagramUrl },
    { label: 'Behance', href: settings.behanceUrl },
    { label: 'LinkedIn', href: settings.linkedinUrl },
  ].filter(channel => channel.href);

  return <section id="contact" className="pt-10 space-y-5 border-t border-[#121212]/20">
      <div className="space-y-3">
        {home.contactKicker && <p className="text-sm tracking-[.15em] uppercase text-[#555555] mb-4">{home.contactKicker}</p>}
        <h2 className="text-3xl sm:text-4xl font-light tracking-tight">{home.contactHeading || 'Contact'}</h2>
        {home.contactSubcopy && <p className="mt-6 max-w-xl text-lg font-light leading-relaxed text-[#333333]">{home.contactSubcopy}</p>}
        {home.contactAvailability && <p className="mt-4 text-sm text-[#555555]">{home.contactAvailability}</p>}
      </div>
      {channels.length > 0 && <div className="border-t border-[#121212]/20">
        {channels.map(channel => <a key={channel.label} href={channel.href}
          target={channel.href?.startsWith('https://') ? '_blank' : undefined}
          rel={channel.href?.startsWith('https://') ? 'noopener noreferrer' : undefined}
          className="group flex items-center justify-between gap-4 border-b border-[#121212]/20 py-5 text-lg sm:text-xl font-light hover:opacity-65 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212]">
          <span>{channel.label}{channel.value && <span className="block text-sm text-[#555555] mt-1">{channel.value}</span>}</span>
          <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
        </a>)}
      </div>}
      {settings.location && <p className="mt-8 text-sm text-[#555555]">{settings.location}</p>}
  </section>;
}

