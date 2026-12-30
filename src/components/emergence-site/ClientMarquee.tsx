import { usePortfolio } from './PortfolioContext';
import { isVideoMedia } from '../../services/driveService';
import type { MediaAsset } from '../../types/portfolio';
import './client-marquee.css';

function logoName(value: string) {
  return value.toLowerCase().replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\blogo(s)?\b/g, ' ').replace(/\s+/g, ' ').trim();
}

export function findClientLogo(client: string, media: MediaAsset[]) {
  const name = logoName(client);
  if (!name) return undefined;
  return media.find(m => m.isPublic && !isVideoMedia(m.mimeType, m.originalUrl) &&
    [m.fileName, m.alt].some(value => /logo/i.test(value || '') && logoName(value || '') === name));
}

export function ClientMarquee() {
  const { aboutContent, media } = usePortfolio();
  const clients = (aboutContent.clients || []).filter(Boolean);
  if (!clients.length) return null;
  const logos = clients.map(client => {
    const asset = findClientLogo(client, media);
    return { client, url: asset?.originalUrl };
  });
  const group = (duplicate: boolean) => <div className="client-marquee-group" aria-hidden={duplicate || undefined}>
    {logos.map(({ client, url }, index) => <div key={index} className="client-marquee-item">
      {url ? <img src={url} alt={duplicate ? '' : client} loading="lazy" /> : <span>{client}</span>}
    </div>)}
  </div>;
  return <section className="client-marquee w-full mt-20" aria-label="Clients">
    <h2 className="text-center text-2xl font-light mb-8">Clients</h2>
    <div className="client-marquee-window"><div className="client-marquee-track">{group(false)}{group(true)}</div></div>
  </section>;
}
