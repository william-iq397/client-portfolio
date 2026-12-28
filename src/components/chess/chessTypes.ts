export type ChessPieceKind = 'queen' | 'knight' | 'rook' | 'king' | 'bishop';

export type ChessSectionId = 'projects' | 'clients' | 'bio' | 'contact' | 'services';

export interface ChessPieceSpec {
  id: ChessPieceKind;
  kind: ChessPieceKind;
  section: ChessSectionId;
  index: string; // '01'..'05'
  shortcut: '1' | '2' | '3' | '4' | '5';
  label: string;
  pieceName: string;
  accent: string;
  accentSoft: string;
  col: number; // 0..7 along X axis (A..H)
  row: number; // 0..7 along Z axis (8..1)
  worldX: number;
  worldZ: number;
  pulsePhase: number;
  rotationY: number;
}

function toWorld(idx: number): number {
  return idx - 3.5;
}

/**
 * Five sculpted matte-black ceramic chess pieces reflecting every major
 * portfolio section managed in the dashboard:
 *   Queen  (Gold     #F5B041) → 01 / PROJECTS  (projects + categories)
 *   Knight (Cyan     #38BDF8) → 02 / CLIENTS   (clients + experience)
 *   Rook   (Purple   #A855F7) → 03 / BIO       (aboutContent)
 *   King   (Emerald  #34D399) → 04 / CONTACT   (siteSettings + contact*)
 *   Bishop (Platinum #E2E8F0) → 05 / SERVICES  (homepageContent.services + philosophy)
 */
export const CHESS_PIECES: ChessPieceSpec[] = [
  {
    id: 'queen',
    kind: 'queen',
    section: 'projects',
    index: '01',
    shortcut: '1',
    label: 'PROJECTS',
    pieceName: 'Queen',
    accent: '#F5B041',
    accentSoft: 'rgba(245, 176, 65, 0.28)',
    col: 1,
    row: 3,
    worldX: toWorld(1),
    worldZ: toWorld(3),
    pulsePhase: 0,
    rotationY: 0,
  },
  {
    id: 'knight',
    kind: 'knight',
    section: 'clients',
    index: '02',
    shortcut: '2',
    label: 'CLIENTS',
    pieceName: 'Knight',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.28)',
    col: 3,
    row: 4,
    worldX: toWorld(3),
    worldZ: toWorld(4),
    pulsePhase: 1.25,
    rotationY: Math.PI / 4,
  },
  {
    id: 'rook',
    kind: 'rook',
    section: 'bio',
    index: '03',
    shortcut: '3',
    label: 'BIO',
    pieceName: 'Rook',
    accent: '#A855F7',
    accentSoft: 'rgba(168, 85, 247, 0.28)',
    col: 5,
    row: 4,
    worldX: toWorld(5),
    worldZ: toWorld(4),
    pulsePhase: 2.5,
    rotationY: 0,
  },
  {
    id: 'king',
    kind: 'king',
    section: 'contact',
    index: '04',
    shortcut: '4',
    label: 'CONTACT',
    pieceName: 'King',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.28)',
    col: 3,
    row: 1,
    worldX: toWorld(3),
    worldZ: toWorld(1),
    pulsePhase: 3.75,
    rotationY: Math.PI * 0.25,
  },
  {
    id: 'bishop',
    kind: 'bishop',
    section: 'services',
    index: '05',
    shortcut: '5',
    label: 'SERVICES',
    pieceName: 'Bishop',
    accent: '#E2E8F0',
    accentSoft: 'rgba(226, 232, 240, 0.26)',
    col: 5,
    row: 2,
    worldX: toWorld(5),
    worldZ: toWorld(2),
    pulsePhase: 5.0,
    rotationY: Math.PI * 0.18,
  },
];

export const PIECE_BY_SECTION: Record<ChessSectionId, ChessPieceSpec> = {
  projects: CHESS_PIECES[0],
  clients: CHESS_PIECES[1],
  bio: CHESS_PIECES[2],
  contact: CHESS_PIECES[3],
  services: CHESS_PIECES[4],
};

export interface LegalSquare {
  col: number;
  row: number;
  intensity: number;
}

/**
 * Returns real legal chess move target squares for subtle hover illumination
 * along each piece's authentic movement pattern.
 */
export function getLegalMoveSquares(spec: ChessPieceSpec): LegalSquare[] {
  const occupied = new Set(CHESS_PIECES.map((p) => `${p.col},${p.row}`));
  const squares: LegalSquare[] = [];

  const inBounds = (c: number, r: number) => c >= 0 && c <= 7 && r >= 0 && r <= 7;

  const pushRay = (dc: number, dr: number, maxSteps = 7) => {
    for (let step = 1; step <= maxSteps; step++) {
      const c = spec.col + dc * step;
      const r = spec.row + dr * step;
      if (!inBounds(c, r)) break;
      const intensity = Math.max(0.24, 1 - step * 0.14);
      squares.push({ col: c, row: r, intensity });
      if (occupied.has(`${c},${r}`)) break;
    }
  };

  if (spec.kind === 'queen') {
    pushRay(1, 0);
    pushRay(-1, 0);
    pushRay(0, 1);
    pushRay(0, -1);
    pushRay(1, 1);
    pushRay(1, -1);
    pushRay(-1, 1);
    pushRay(-1, -1);
  } else if (spec.kind === 'rook') {
    pushRay(1, 0);
    pushRay(-1, 0);
    pushRay(0, 1);
    pushRay(0, -1);
  } else if (spec.kind === 'bishop') {
    pushRay(1, 1);
    pushRay(1, -1);
    pushRay(-1, 1);
    pushRay(-1, -1);
  } else if (spec.kind === 'king') {
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (dc === 0 && dr === 0) continue;
        const c = spec.col + dc;
        const r = spec.row + dr;
        if (inBounds(c, r)) squares.push({ col: c, row: r, intensity: 0.9 });
      }
    }
  } else if (spec.kind === 'knight') {
    const jumps = [
      [1, 2],
      [2, 1],
      [-1, 2],
      [-2, 1],
      [1, -2],
      [2, -1],
      [-1, -2],
      [-2, -1],
    ];
    for (const [dc, dr] of jumps) {
      const c = spec.col + dc;
      const r = spec.row + dr;
      if (inBounds(c, r)) squares.push({ col: c, row: r, intensity: 0.95 });
    }
  }

  return squares;
}
