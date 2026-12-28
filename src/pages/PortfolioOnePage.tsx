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
import { applySiteSeo } from '../lib/seo';
import {
  CHESS_PIECES,
  PIECE_BY_SECTION,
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
  type HoveredLabelState,
} from '../components/chess/ChessBoard3D';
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
 * Zero-clutter isometric 3D chessboard landing screen with Zoom-Through Portal
 * transitions into full-screen, color-coded obsidian editorial section pages.
 */
export const PortfolioOnePage: React.FC = () => {
  const initialCache = useMemo(() => getCachedPublicPortfolio(), []);
  const [bundle, setBundle] = useState<PublicPortfolioBundle>(initialCache || EMPTY_BUNDLE);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isChessSoundEnabled());

  const [focusedPieceId, setFocusedPieceId] = useState<string | null>(null);
  // Controls 3D Zoom-Through camera target immediately on click
  const [zoomSection, setZoomSection] = useState<ChessSectionId | null>(null);
  // Controls full-screen editorial page visibility after zoom-through
  const [activePage, setActivePage] = useState<ChessSectionId | null>(null);
  // Brief atmospheric color wash blooming during Zoom-Through
  const [washAccent, setWashAccent] = useState<string | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<HoveredLabelState | null>(null);

  const lastHoveredIdRef = useRef<string | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const washTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      stopAmbientHum();
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (washTimerRef.current) window.clearTimeout(washTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setBundle(data);
        applySiteSeo(data.siteSettings);
      })
      .catch(() => {
        // Keep existing cache or empty state cleanly
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleFocusPiece = useCallback((piece: ChessPieceSpec | null) => {
    const nextId = piece ? piece.id : null;
    if (nextId && nextId !== lastHoveredIdRef.current) {
      playCeramicHover();
    }
    lastHoveredIdRef.current = nextId;
    setFocusedPieceId(nextId);
  }, []);

  // Zoom-Through Portal sequence (600ms camera plunge + expanding accent wash -> full page)
  const handleSelectPiece = useCallback(
    (piece: ChessPieceSpec) => {
      if (zoomSection || activePage) return;
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (washTimerRef.current) window.clearTimeout(washTimerRef.current);

      setFocusedPieceId(null);
      setHoveredLabel(null);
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

  // Switch between full-screen pages seamlessly (e.g. Services -> Contact)
  const handleNavigateSection = useCallback((nextSection: ChessSectionId) => {
    const spec = PIECE_BY_SECTION[nextSection];
    setZoomSection(nextSection);
    setActivePage(nextSection);
    setWashAccent(spec.accent);
    if (washTimerRef.current) window.clearTimeout(washTimerRef.current);
    washTimerRef.current = window.setTimeout(() => setWashAccent(null), 500);
  }, []);

  // Smooth zoom back out to the centered chessboard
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

  const handleHoveredLabelChange = useCallback((next: HoveredLabelState | null) => {
    setHoveredLabel((prev) => {
      if (!next && !prev) return prev;
      if (
        next &&
        prev &&
        next.piece.id === prev.piece.id &&
        Math.abs(next.x - prev.x) < 1.5 &&
        Math.abs(next.y - prev.y) < 1.5
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  // Keyboard shortcuts: 1-5 jump directly, Arrow keys cycle focus, Enter opens, ESC returns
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
      {/* Full-viewport 3D Isometric Chessboard with Zoom-Through fade */}
      <motion.main
        animate={
          isPortalActive
            ? { opacity: 0 }
            : { opacity: 1 }
        }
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
          onHoveredLabelChange={handleHoveredLabelChange}
        />
      </motion.main>

      {/* Subtle Expanding Atmospheric Color Wash during Zoom-Through Portal */}
      <AnimatePresence>
        {washAccent && (
          <motion.div
            key="portal-wash"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 0.24, 0], scale: [0.4, 1.4, 2.2] }}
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

      {/* Minimal single-line floating label directly beside the hovered piece */}
      <AnimatePresence>
        {!isPortalActive && hoveredLabel && (
          <motion.div
            key={`label-${hoveredLabel.piece.id}`}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed z-30 flex items-center gap-2.5 whitespace-nowrap"
            style={{
              left: Math.min(Math.max(hoveredLabel.x + 28, 20), window.innerWidth - 190),
              top: Math.min(Math.max(hoveredLabel.y - 12, 24), window.innerHeight - 40),
            }}
            aria-live="polite"
          >
            <span
              className="w-4 h-px"
              style={{ backgroundColor: hoveredLabel.piece.accent }}
              aria-hidden="true"
            />
            <span className="font-mono-tabular text-[11px] tracking-[0.22em] uppercase text-white/92 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              <span style={{ color: hoveredLabel.piece.accent }}>
                {hoveredLabel.piece.index}
              </span>{' '}
              / {hoveredLabel.piece.label}
            </span>
          </motion.div>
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

      {/* Full-Screen Editorial Section Page */}
      <div className="select-text">
        <SectionPage
          section={activePage}
          bundle={bundle}
          onClose={handleClosePage}
          onNavigateSection={handleNavigateSection}
        />
      </div>
    </div>
  );
};
