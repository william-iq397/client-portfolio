import { motion, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';

export function StorySceneStage({ progress }: { progress: MotionValue<number> }) {
  const reduced = useReducedMotion();
  const floorOpacity = useTransform(progress, [0, 0.025, 0.075], [0, 0.3, 1]);
  const floorY = useTransform(progress, [0, 0.075], [24, 0]);
  const deerX = useTransform(progress, [0, 1], ['0vw', '3vw']);
  const reflectionOpacity = useTransform(progress, [0, 0.05, 0.09], [0.75, 0.65, 0.35]);
  const glintX = useTransform(progress, [0, 1], ['-8vw', '12vw']);

  return (
    <div className="story-stage" aria-hidden="true">
      <motion.div className="story-stage-horizon" style={{ opacity: reduced ? 1 : floorOpacity }}>
        <motion.div className="story-stage-glints" style={{ x: reduced ? 0 : glintX }}>
          <span /><span /><span />
        </motion.div>
      </motion.div>
      <motion.div className="story-stage-floor" style={{ opacity: reduced ? 1 : floorOpacity, y: reduced ? 0 : floorY }} />
      <motion.div className="story-stage-deer" style={{ x: reduced ? 0 : deerX }}>
        <motion.img className="story-stage-reflection" src="/emergence-story/reflection.webp" alt="" style={{ opacity: reduced ? 0.5 : reflectionOpacity }} />
        <img className="story-stage-deer-art" src="/emergence-story/deer.webp" alt="" />
      </motion.div>
    </div>
  );
}
