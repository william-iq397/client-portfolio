import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePortfolio, projectCover, ProjectCover } from './PortfolioContext';

export function HomeDashboardSections() {
  const data = usePortfolio();
  const h = data.homepageContent;
  const featured = (h.featuredProjectIds || []).map(id => data.projects.find(p => p.id === id)).filter(p => p !== undefined);
  const hasContent = h.heroSubtitle || h.philosophyStatement || featured.length || h.aboutPreviewBody || h.services?.length || h.contactHeading || h.heroPrimaryCtaLabel || h.heroSecondaryCtaLabel;
  if (!hasContent) return null;
  const reveal = { initial: { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: .55 } };
  return <section className="max-w-4xl mx-auto px-6 py-20 space-y-20 font-emergence">
    {h.heroSubtitle && <motion.p {...reveal} className="text-lg font-light">{h.heroSubtitle}</motion.p>}
    {(h.heroPrimaryCtaLabel || h.heroSecondaryCtaLabel) && <div className="flex gap-6 flex-wrap">
      {h.heroPrimaryCtaLabel && <Link className="emergence-link" to="/projects">{h.heroPrimaryCtaLabel}</Link>}
      {h.heroSecondaryCtaLabel && <Link className="emergence-link" to="/about">{h.heroSecondaryCtaLabel}</Link>}
    </div>}
    {h.philosophyStatement && <motion.div {...reveal}><p className="text-sm">{h.philosophyLabel}</p><h2 className="text-3xl font-light mt-3">{h.philosophyStatement}</h2><Link className="emergence-link inline-block mt-4" to="/story">Story</Link></motion.div>}
    {featured.length > 0 && <motion.div {...reveal}><p className="text-sm">{h.featuredKicker}</p><h2 className="text-3xl font-light mb-6">{h.featuredSectionTitle}</h2>
      <div className="grid sm:grid-cols-2 gap-8">{featured.map(p => {
        const image = projectCover(p, data);
        return <Link key={p.id} to={'/work/' + encodeURIComponent(p.slug)} className="block">
          {image && <ProjectCover project={p} data={data} className="aspect-[4/3] w-full object-cover" />}
          <h3 className="text-xl mt-3">{p.title}</h3>
        </Link>;
      })}</div>
    </motion.div>}
    {h.aboutPreviewBody && <motion.div {...reveal}><h2 className="text-3xl font-light">{h.aboutPreviewHeading}</h2><p className="mt-3 whitespace-pre-line">{h.aboutPreviewBody}</p><Link to="/about" className="emergence-link inline-block mt-4">About</Link></motion.div>}
    {Boolean(h.services?.length) && <motion.div {...reveal}><p className="text-sm">{h.servicesKicker}</p><h2 className="text-3xl font-light">{h.servicesHeading}</h2>
      {h.services.map(s => <article key={s.id} className="mt-6"><h3 className="text-xl">{s.number} {s.title}</h3><p>{s.description}</p><p className="text-sm">{s.deliverables?.join(' · ')}</p></article>)}
    </motion.div>}
    {h.contactHeading && <motion.div {...reveal}><p className="text-sm">{h.contactKicker}</p><h2 className="text-3xl font-light">{h.contactHeading}</h2><p>{h.contactSubcopy}</p><p>{h.contactAvailability}</p>
      {data.siteSettings.email && <a className="emergence-link" href={'mailto:' + data.siteSettings.email}>{data.siteSettings.email}</a>}
    </motion.div>}
  </section>;
}
