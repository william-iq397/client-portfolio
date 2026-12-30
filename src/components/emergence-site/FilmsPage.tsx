import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { EditorialImage } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import { projectCover, usePortfolio } from './PortfolioContext';

export function FilmsPage() {
  const data = usePortfolio();
  const reduced = useReducedMotion();
  const filmCategories = new Set(data.categories.filter(c => /^(films?|video|cinema|motion)$/i.test(c.slug) ||
    /^(films?|video|cinema|motion)$/i.test(c.name)).map(c => c.id));
  const videos = data.projects.map(project => {
    const cover = data.media.find(m => m.id === project.coverMediaId || m.originalUrl === project.coverImageUrl);
    const candidates = [
      ...(project.coverImageUrl || cover?.originalUrl ? [{ url: project.coverImageUrl || cover?.originalUrl || '', mimeType: cover?.mimeType, alt: project.title, driveFileId: cover?.driveFileId }] : []),
      ...(project.media || []).map(m => ({ url: m.originalUrl, mimeType: m.mimeType, alt: m.alt, driveFileId: m.driveFileId })),
      ...(project.layout || []).flatMap(b => b.images.map(m => ({ url: m.url, mimeType: m.mimeType, alt: m.alt, driveFileId: m.driveFileId }))),
    ];
    const seen = new Set<string>();
    const clips = candidates.filter(m => {
      if (!m.url || seen.has(m.url) || !isVideoMedia(m.mimeType, m.url)) return false;
      seen.add(m.url); return true;
    });
    return { project, clips, inCategory: project.categoryIds?.some(id => filmCategories.has(id)) };
  }).filter(item => item.inCategory || item.clips.length);
  const usedClips = new Set(videos.flatMap(item => item.clips.map(clip => clip.url)));
  const standalone = data.media.filter(asset => asset.isPublic && !usedClips.has(asset.originalUrl) &&
    isVideoMedia(asset.mimeType, asset.originalUrl));
  const fallback = data.projects.filter(p => p.featured);
  const archive = (fallback.length ? fallback : data.projects).slice(0, 3);

  return <section className="min-h-[100dvh] bg-[#111111] text-[#F4F4F4] font-emergence px-6 sm:px-12 pt-28 pb-20">
    <motion.div className="max-w-6xl mx-auto" initial={reduced ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }}>
      <p className="text-xs uppercase tracking-[.2em] text-white/60 mb-4">Moving image</p>
      <h1 className="text-5xl sm:text-7xl font-light mb-8">Films</h1>
      {videos.length || standalone.length ? <div className="space-y-16">
        {videos.map(({ project, clips }) => <article key={project.id} className="space-y-5">
          {clips.length ? clips.map(clip => <EditorialImage key={clip.url} src={clip.url}
            alt={clip.alt || project.title} mimeType={clip.mimeType} driveFileId={clip.driveFileId}
            aspectRatio="16:9" variant="emergence" videoInteractive />) :
            projectCover(project, data) && <img src={projectCover(project, data)} alt={project.title} className="w-full aspect-video object-cover" loading="lazy" />}
          <Link to={'/work/' + encodeURIComponent(project.slug)} className="text-2xl font-light underline underline-offset-4">{project.title}</Link>
        </article>)}
        {standalone.map(asset => <article key={asset.id} className="space-y-5">
          <EditorialImage src={asset.originalUrl} alt={asset.alt || asset.fileName}
            mimeType={asset.mimeType} driveFileId={asset.driveFileId} aspectRatio="16:9" variant="emergence" videoInteractive />
          <h2 className="text-2xl font-light">{asset.alt || asset.fileName}</h2>
        </article>)}
      </div> : <>
        <p className="max-w-xl text-lg font-light text-white/75">Film selections will appear here as they are published. Explore the current work in the meantime.</p>
        {archive.length > 0 && <div className="mt-12">
          <h2 className="text-sm uppercase tracking-[.18em] text-white/60 mb-6">From the archive</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {archive.map(project => <Link key={project.id} to={'/work/' + encodeURIComponent(project.slug)} className="block">
              {projectCover(project, data) && <img src={projectCover(project, data)} alt="" loading="lazy" className="w-full aspect-video object-cover" />}
              <span className="block mt-3 text-lg">{project.title}</span>
            </Link>)}
          </div>
        </div>}
        <Link to="/projects" className="inline-block mt-10 underline underline-offset-4">Explore projects</Link>
      </>}
    </motion.div>
  </section>;
}
