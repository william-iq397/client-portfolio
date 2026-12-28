import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  EMPTY_ABOUT_CONTENT,
  EMPTY_HOMEPAGE_CONTENT,
  EMPTY_SITE_SETTINGS,
  fetchPublicPortfolio,
  getCachedPublicPortfolio,
  type PublicPortfolioBundle,
} from '../services/portfolioService';
import { applySectionSeo, applySiteSeo } from '../lib/seo';
import {
  CHESS_PIECES,
  PIECE_BY_SECTION,
  type ChessPieceKind,
  type ChessPieceSpec,
  type ChessSectionId,
} from '../components/chess/chessTypes';
import {
  isChessSoundEnabled,
  playCeramicHover,
  playDrawerClose,
  playDrawerOpen,
  setChessSoundEnabled,
  stopAmbientHum,
} from '../components/chess/chessAudio';
import {
  ChessBoard3D,
  type ProjectedLabelsMap,
} from '../components/chess/ChessBoard3D';
import { LuxuryIntroBanner } from '../components/chess/LuxuryIntroBanner';
import { SectionPage } from '../components/chess/SectionPage';

const EMPTY_BUNDLE: PublicPortfolioBundle = {
  siteSettings: EMPTY_SITE_SETTINGS,
  homepageContent: EMPTY_HOMEPAGE_CONTENT,
  aboutContent: EMPTY_ABOUT_CONTENT,
  categories: [],
  projects: [],
  media: [],
  isFromFirestore: false,
};

/**
 * Full-viewport dark isometric 3D chessboard landing screen with subtle, clickable
 * editorial titles floating cleanly above each piece and Zoom-Through Portal transitions.
 */
export const PortfolioOnePage: React.FC = () => {
  const initialCache = useMemo(() => getCachedPublicPortfolio(), []);
  const [bundle, setBundle] = useState<PublicPortfolioBundle>(initialCache || EMPTY_BUNDLE);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isChessSoundEnabled());

  const [focusedPieceId, setFocusedPieceId] = useState<string | null>(null);
  const [zoomSection, setZoomSection] = useState<ChessSectionId | null>(null);
  const [activePage, setActivePage] = useState<ChessSectionId | null>(null);
  const [washAccent, setWashAccent] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const labelElsRef = useRef<Partial<Record<ChessPieceKind, HTMLButtonElement | null>>>({});
  const lastHoveredIdRef = useRef<string | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const washTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const introTimer = window.setTimeout(() => {
      setShowIntro(false);
    }, 1500);
    return () => {
      window.clearTimeout(introTimer);
      stopAmbientHum();
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (washTimerRef.current) window.clearTimeout(washTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialCache) {
      applySiteSeo(
        initialCache.siteSettings,
        initialCache.homepageContent,
        initialCache.aboutContent
      );
    }
    let mounted = true;
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setBundle(data);
        applySiteSeo(data.siteSettings, data.homepageContent, data.aboutContent);
      })
      .catch(() => {
        // Keep cached or empty bundle cleanly
      });
    return () => {
      mounted = false;
    };
  }, [initialCache]);

  // Dynamically keep document title, meta description, and monogram favicon synced with the active section
  useEffect(() => {
    if (!activePage) {
      applySiteSeo(bundle.siteSettings, bundle.homepageContent, bundle.aboutContent);
      return;
    }
    const piece = PIECE_BY_SECTION[activePage];
    const sectionDescription =
      activePage === 'projects'
        ? bundle.homepageContent.workTitle || bundle.siteSettings.seoDescription
        : activePage === 'clients'
        ? bundle.siteSettings.seoDescription || bundle.homepageContent.heroSubtitle
        : activePage === 'bio'
        ? bundle.aboutContent.headline || bundle.aboutContent.biography
        : activePage === 'contact'
        ? bundle.homepageContent.contactSubcopy || bundle.homepageContent.contactHeading || ''
        : bundle.homepageContent.philosophyStatement || bundle.homepageContent.servicesHeading || '';

    applySectionSeo(
      piece.label,
      sectionDescription,
      piece.accent,
      bundle.siteSettings
    );
  }, [activePage, bundle.siteSettings, bundle.homepageContent, bundle.aboutContent]);

  const handleFocusPiece = useCallback((piece: ChessPieceSpec | null) => {
    const nextId = piece ? piece.id : null;
    if (nextId && nextId !== lastHoveredIdRef.current) {
      playCeramicHover();
    }
    lastHoveredIdRef.current = nextId;
    setFocusedPieceId(nextId);
  }, []);

  const handleSelectPiece = useCallback(
    (piece: ChessPieceSpec) => {
      if (zoomSection || activePage) return;
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (washTimerRef.current) window.clearTimeout(washTimerRef.current);

      setFocusedPieceId(null);
      lastHoveredIdRef.current = null;

      setZoomSection(piece.section);
      setWashAccent(piece.accent);
      playDrawerOpen();

      openTimerRef.current = window.setTimeout(() => {
        setActivePage(piece.section);
      }, 420);

      washTimerRef.current = window.setTimeout(() => {
        setWashAccent(null);
      }, 780);
    },
    [zoomSection, activePage]
  );

  const handleNavigateSection = useCallback((nextSection: ChessSectionId) => {
    const spec = PIECE_BY_SECTION[nextSection];
    setZoomSection(nextSection);
    setActivePage(nextSection);
    setWashAccent(spec.accent);
    if (washTimerRef.current) window.clearTimeout(washTimerRef.current);
    washTimerRef.current = window.setTimeout(() => setWashAccent(null), 500);
  }, []);

  const handleClosePage = useCallback(() => {
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    setActivePage(null);
    setZoomSection(null);
    setWashAccent(null);
    playDrawerClose();
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => setChessSoundEnabled(!prev));
  }, []);

  // Zero-rerender 60fps positioning for all 5 persistent piece titles
  const handleProjectLabels = useCallback((labels: ProjectedLabelsMap) => {
    for (let i = 0; i < CHESS_PIECES.length; i++) {
      const piece = CHESS_PIECES[i];
      const el = labelElsRef.current[piece.id];
      if (!el) continue;
      const pt = labels[piece.id];
      if (!pt.visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = '';
        el.style.pointerEvents = '';
      }
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (activePage || zoomSection) handleClosePage();
        return;
      }

      if (isTyping) return;

      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const match = CHESS_PIECES.find((p) => p.shortcut === e.key);
        if (match) {
          if (activePage === match.section) return;
          if (activePage) {
            handleNavigateSection(match.section);
          } else {
            handleSelectPiece(match);
          }
        }
        return;
      }

      if (!zoomSection && !activePage && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const curIdx = CHESS_PIECES.findIndex((p) => p.id === focusedPieceId);
        const next = CHESS_PIECES[(curIdx + 1) % CHESS_PIECES.length];
        handleFocusPiece(next);
        return;
      }

      if (!zoomSection && !activePage && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        e.preventDefault();
        const curIdx = CHESS_PIECES.findIndex((p) => p.id === focusedPieceId);
        const next =
          CHESS_PIECES[(curIdx - 1 + CHESS_PIECES.length) % CHESS_PIECES.length];
        handleFocusPiece(next);
        return;
      }

      if (!zoomSection && !activePage && (e.key === 'Enter' || e.key === ' ') && focusedPieceId) {
        e.preventDefault();
        const match = CHESS_PIECES.find((p) => p.id === focusedPieceId);
        if (match) handleSelectPiece(match);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePage,
    zoomSection,
    focusedPieceId,
    handleClosePage,
    handleFocusPiece,
    handleNavigateSection,
    handleSelectPiece,
  ]);

  const isPortalActive = Boolean(zoomSection || activePage);

  return (
    <div
      className="chess-root relative w-screen h-[100dvh] overflow-hidden select-none text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 48%, #12141a 0%, #0a0b10 46%, #050507 100%)',
      }}
    >
      {/* Full-viewport 3D Isometric Chessboard */}
      <motion.main
        animate={isPortalActive ? { opacity: 0 } : { opacity: 1 }}
        transition={{
          duration: isPortalActive ? 0.48 : 0.44,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="w-full h-full"
        style={{
          visibility: activePage ? 'hidden' : 'visible',
          pointerEvents: isPortalActive ? 'none' : 'auto',
        }}
      >
        <ChessBoard3D
          activeSection={zoomSection}
          focusedPieceId={focusedPieceId}
          paused={Boolean(activePage)}
          onFocusPiece={handleFocusPiece}
          onSelectPiece={handleSelectPiece}
          onProjectLabels={handleProjectLabels}
        />
      </motion.main>

      {/* Subtle, clickable professional titles anchored directly above each chess piece */}
      <div
        className={`fixed inset-0 z-20 pointer-events-none transition-opacity duration-500 ${
          isPortalActive || showIntro ? 'opacity-0' : 'opacity-100'
        }`}
        aria-label="Portfolio sections"
      >
        {CHESS_PIECES.map((piece) => {
          const isFocused = focusedPieceId === piece.id;
          const isDimmed = Boolean(focusedPieceId && !isFocused);
          return (
            <button
              key={piece.id}
              ref={(el) => {
                labelElsRef.current[piece.id] = el;
              }}
              type="button"
              onMouseEnter={() => !isPortalActive && handleFocusPiece(piece)}
              onMouseLeave={() => !isPortalActive && handleFocusPiece(null)}
              onFocus={() => !isPortalActive && handleFocusPiece(piece)}
              onBlur={() => !isPortalActive && handleFocusPiece(null)}
              onClick={() => handleSelectPiece(piece)}
              className={`group fixed left-0 top-0 pointer-events-auto flex flex-col items-center gap-1 px-1.5 sm:px-2.5 py-1 cursor-pointer whitespace-nowrap transition-opacity duration-200 focus-visible:outline-none ${
                isDimmed ? 'opacity-35' : isFocused ? 'opacity-100' : 'opacity-85 hover:opacity-100'
              }`}
              style={{
                willChange: 'transform, opacity',
                textShadow: '0 2px 12px rgba(0, 0, 0, 0.95)',
              }}
            >
              <span className="font-sans-swiss text-[11px] sm:text-[13px] font-medium tracking-[0.015em] text-[#F2F0EB]">
                {piece.label}
              </span>
              <span
                className="h-px transition-all duration-200"
                style={{
                  width: isFocused ? '28px' : '14px',
                  backgroundColor: piece.accent,
                  opacity: isFocused ? 0.95 : 0.6,
                }}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* Subtle Expanding Atmospheric Color Wash during Zoom-Through Portal */}
      <AnimatePresence>
        {washAccent && (
          <motion.div
            key="portal-wash"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 0.22, 0], scale: [0.4, 1.4, 2.2] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-30"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${washAccent} 0%, transparent 65%)`,
            }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Ultra-discreet optional sound toggle (OFF by default) */}
      <button
        type="button"
        onClick={handleToggleSound}
        title={soundEnabled ? 'Mute sound' : 'Enable sound'}
        aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
        className={`fixed bottom-5 right-5 z-20 w-8 h-8 flex items-center justify-center transition-opacity cursor-pointer ${
          soundEnabled
            ? 'text-white opacity-65 hover:opacity-100'
            : 'text-white opacity-20 hover:opacity-75'
        } ${isPortalActive ? 'pointer-events-none opacity-0' : ''}`}
      >
        {soundEnabled ? (
          <Volume2 className="w-3.5 h-3.5" />
        ) : (
          <VolumeX className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Full-Screen Responsive Editorial Section Page */}
      <div className="select-text">
        <SectionPage
          section={activePage}
          bundle={bundle}
          onClose={handleClosePage}
          onNavigateSection={handleNavigateSection}
        />
      </div>

      {/* 1.5-second Luxury Identity Entrance Banner */}
      <LuxuryIntroBanner
        visible={showIntro}
        siteSettings={bundle.siteSettings}
        homepageContent={bundle.homepageContent}
        onDismiss={() => setShowIntro(false)}
      />
    </div>
  );
};
