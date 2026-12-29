import { motion } from 'framer-motion';
import { usePortfolio, projectCover, ProjectCover } from './PortfolioContext';

export function CollectionPage({ category, onStepPage }: { category: string; onStepPage: (path: string) => void }) {
  const data = usePortfolio();
  const categories = data.categories.filter(c => c.slug === category);
  const ids = categories.map(c => c.id);
  const projects = data.projects.filter(p => p.categoryIds?.some(id => ids.includes(id)));
  return <section className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 pt-24 pb-20">
    <h1 className="text-3xl sm:text-5xl font-extralight uppercase tracking-[0.08em]">{categories[0]?.name || category.replace(/-/g, ' ')}</h1>
    {categories[0]?.description && <p className="mt-5 max-w-2xl">{categories[0].description}</p>}
    {projects.length ? <div className="pt-14 space-y-16">{projects.map(p => {
      const image = projectCover(p, data);
      return <motion.article key={p.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <button type="button" onClick={() => onStepPage('/work/' + encodeURIComponent(p.slug))} className="text-left cursor-pointer">
          {image && <ProjectCover project={p} data={data} className="w-full max-w-3xl aspect-[4/3] object-cover" />}
          <h2 className="mt-4 text-2xl">{p.title}</h2>
        </button>
        {p.subtitle && <p className="mt-2">{p.subtitle}</p>}
      </motion.article>;
    })}</div> : <p className="mt-8">No published projects in this collection yet.</p>}
  </section>;
}
