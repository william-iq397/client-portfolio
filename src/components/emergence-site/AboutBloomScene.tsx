import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './about-bloom.css';

const petals = [
  { image: 'inner-left', side: 'left', angle: 19 },
  { image: 'inner-right', side: 'right', angle: -19 },
  { image: 'outer-left', side: 'left', angle: 37 },
  { image: 'outer-right', side: 'right', angle: -37 },
] as const;

export function AboutBloomScene({ children }: { children: ReactNode }) {
  const timeline = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [longCopy, setLongCopy] = useState(false);
  useEffect(() => {
    const measure = () => setLongCopy((copy.current?.offsetHeight || 0) > window.innerHeight * 0.45);
    const observer = new ResizeObserver(measure);
    if (copy.current) observer.observe(copy.current);
    window.addEventListener('resize', measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: timeline, offset: ['start start', 'end end'] });
  const baseTop = useTransform(scrollYProgress, [0, 0.55, 0.88], ['74%', '74%', '89%']);
  const seedY = useTransform(scrollYProgress, [0, 0.43, 0.55, 0.85], ['0dvh', '0dvh', '-12dvh', '-57dvh']);
  const seedOpacity = useTransform(scrollYProgress, [0, 0.28, 0.42], [0, 0, 1]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7, 0.94], [0, 0, 1]);
  const flowerOpacity = useTransform(scrollYProgress, [0.86, 1], [1, 0]);
  const copyY = useTransform(scrollYProgress, [0.7, 0.94], [16, 0]);

  return (
    <section className={'about-bloom-track' + (reduced ? ' about-bloom-reduced' : '') + (longCopy ? ' about-bloom-long' : '')}>
      <div className="about-bloom-pin" ref={timeline}>
        <div className="about-bloom-stage" aria-hidden="true">
          <motion.div className="about-bloom-base" style={{ top: reduced ? '89%' : baseTop }}>
            <div className="about-bloom-stem" />
            <motion.div className="about-bloom-petals" style={{ opacity: longCopy && !reduced ? flowerOpacity : 1 }}>
              {petals.map(petal => <Petal key={petal.image} {...petal} progress={scrollYProgress} reduced={Boolean(reduced)} />)}
              <img className="about-bloom-core" src="/emergence-about/core.webp" alt="" />
            </motion.div>
            <motion.div className="about-bloom-seed" style={{
              y: reduced ? '-57dvh' : seedY,
              opacity: reduced ? 1 : seedOpacity,
            }}>
              <img src="/emergence-about/seed.webp" alt="" />
            </motion.div>
          </motion.div>
        </div>
      </div>
      <div className="about-bloom-copy" ref={copy}>
        <motion.div
          style={reduced || longCopy ? undefined : { opacity: copyOpacity, y: copyY }}
          initial={longCopy && !reduced ? { opacity: 0, y: 12 } : false}
          whileInView={longCopy && !reduced ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5">
          {children}
        </motion.div>
      </div>
      {longCopy && <div className="about-bloom-end" aria-hidden="true">
        <div className="about-bloom-end-flower">
          {petals.map(petal => <img key={petal.image} src={'/emergence-about/' + petal.image + '.webp'}
            className={'about-bloom-petal about-bloom-' + petal.side + (petal.image.startsWith('outer') ? ' about-bloom-outer' : '')} alt="" />)}
          <img className="about-bloom-core" src="/emergence-about/core.webp" alt="" />
        </div>
      </div>}
    </section>
  );
}

function Petal({ image, side, angle, progress, reduced }: {
  image: string;
  side: 'left' | 'right';
  angle: number;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  reduced: boolean;
}) {
  const rotation = useTransform(progress, [0, 0.14, 0.52], [angle, angle, 0]);
  return <motion.img
    src={'/emergence-about/' + image + '.webp'}
    alt=""
    className={'about-bloom-petal about-bloom-' + side + (image.startsWith('outer') ? ' about-bloom-outer' : '')}
    style={{ rotate: reduced ? 0 : rotation }}
  />;
}
