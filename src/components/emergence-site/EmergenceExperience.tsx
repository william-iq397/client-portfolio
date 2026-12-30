import { HomeDashboardSections } from './HomeDashboardSections';
import { CollectionPage } from './CollectionPage';
import { PortfolioProvider, usePortfolio } from './PortfolioContext';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { EMERGENCE_PAGES } from './emergenceData';
import { EmergencePageShell } from './EmergenceShell';
import { CrescentLoader } from './emergenceArtifacts';
import { HomeHeroPage } from './HomeHeroPage';
import { FilmsPage } from './FilmsPage';
import { NotFoundPage } from '../../pages/NotFoundPage';
import {
  AboutPage,
  ProjectsIndexPage,
  ShopPage,
  StoryPage,
} from './InteriorPages';

/**
 * Video-faithful page transition orchestrator:
 * Brief dark blink (~160ms) -> #E4E4E4 rotating crescent loader (~340ms) -> smooth page reveal.
 */
export const EmergenceExperience: React.FC = () => (
  <PortfolioProvider><ExperienceRoutes /></PortfolioProvider>
);

const ExperienceRoutes: React.FC = () => {
  const { siteSettings } = usePortfolio();
  const location = useLocation();
  const navigate = useNavigate();

  const [transitionStage, setTransitionStage] = useState<'idle' | 'black' | 'loader'>('idle');
  const timersRef = useRef<number[]>([]);

  const currentPage =
    EMERGENCE_PAGES.find((p) => p.path === location.pathname) || EMERGENCE_PAGES[0];

  useEffect(() => {
    if (location.hash === '#contact' && location.pathname === '/about') {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [location.hash, location.pathname]);

  useEffect(() => {
    const brand = siteSettings.seoTitle || siteSettings.studioName || siteSettings.designerName || 'Home';
    document.title = currentPage.pageNum === 1 ? brand : currentPage.title + ' — ' + brand;
  }, [currentPage.pageNum, currentPage.title, siteSettings]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleStepPage = useCallback(
    (path: string) => {
      if (path === location.pathname) return;
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];

      // Exact Readymag transition seen in video at 0:18, 0:35, 0:47, 1:18
      setTransitionStage('black');
      const t1 = window.setTimeout(() => {
        navigate(path);
        setTransitionStage('loader');
      }, 160);
      const t2 = window.setTimeout(() => {
        setTransitionStage('idle');
      }, 760);
      timersRef.current.push(t1, t2);
    },
    [location.pathname, navigate]
  );

  return (
    <div className="min-h-screen w-full bg-[#E4E4E4] text-[#121212] overflow-x-clip">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <EmergencePageShell
              pageNum={1}
              showHeader={false}
              showFooter={true}
              onStepPage={handleStepPage}
            >
              <HomeHeroPage onStepPage={handleStepPage} />
              <HomeDashboardSections />
            </EmergencePageShell>
          }
        />
        <Route
          path="/story"
          element={
            <EmergencePageShell pageNum={2} showFooter={false} onStepPage={handleStepPage}>
              <StoryPage />
            </EmergencePageShell>
          }
        />
        <Route
          path="/rug"
          element={
            <EmergencePageShell pageNum={3} onStepPage={handleStepPage}>
              <CollectionPage category="rug" onStepPage={handleStepPage} />
            </EmergencePageShell>
          }
        />
        <Route
          path="/shop"
          element={
            <EmergencePageShell pageNum={4} shopFooter onStepPage={handleStepPage}>
              <ShopPage onStepPage={handleStepPage} />
            </EmergencePageShell>
          }
        />
        <Route path="/contact" element={<Navigate to="/about" replace />} />
        <Route path="/films" element={
          <EmergencePageShell pageNum={11} onStepPage={handleStepPage}>
            <FilmsPage />
          </EmergencePageShell>
        } />
        <Route
          path="/about"
          element={
            <EmergencePageShell pageNum={5} showFooter={false} onStepPage={handleStepPage}>
              <AboutPage />
            </EmergencePageShell>
          }
        />
        <Route
          path="/projects"
          element={
            <EmergencePageShell pageNum={6} onStepPage={handleStepPage}>
              <ProjectsIndexPage onStepPage={handleStepPage} />
            </EmergencePageShell>
          }
        />
        <Route
          path="/army-books"
          element={
            <EmergencePageShell pageNum={7} onStepPage={handleStepPage}>
              <CollectionPage category="army-books" onStepPage={handleStepPage} />
            </EmergencePageShell>
          }
        />
        <Route
          path="/stories"
          element={
            <EmergencePageShell pageNum={8} onStepPage={handleStepPage}>
              <CollectionPage category="stories" onStepPage={handleStepPage} />
            </EmergencePageShell>
          }
        />
        <Route
          path="/digital-art"
          element={
            <EmergencePageShell pageNum={9} onStepPage={handleStepPage}>
              <CollectionPage category="digital-art" onStepPage={handleStepPage} />
            </EmergencePageShell>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {/* Authentic black-blink + crescent loader curtain on every route jump */}
      <AnimatePresence>
        {transitionStage === 'black' && (
          <motion.div
            key="tx-black"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-[120] bg-[#050505] pointer-events-none"
          />
        )}
        {transitionStage === 'loader' && (
          <motion.div
            key="tx-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <CrescentLoader />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
