export type ChessPieceKind = 'queen' | 'knight' | 'rook' | 'king' | 'bishop';

export type ChessSectionId = 'projects' | 'clients' | 'bio' | 'contact' | 'services';

export interface ChessPieceSpec {
  id: ChessPieceKind;
  kind: ChessPieceKind;
  section: ChessSectionId;
  index: string;
  shortcut: '1' | '2' | '3' | '4' | '5';
  label: string;
  pieceName: string;
  accent: string;
  accentSoft: string;
  col: number; // 0..7 along X axis (A..H)
  row: number; // 0..7 along Z axis (8..1)
  worldX: number;
  worldZ: number;
  labelY: number; // Vertical height where the floating title rests above the piece
  pulsePhase: number;
  rotationY: number;
}

function toWorld(idx: number): number {
  return idx - 3.5;
}

/**
 * Five sculpted obsidian-ceramic chess pieces arranged in an open, non-overlapping
 * pentagon formation across the 8x8 board so every piece and its title remain
 * effortlessly clickable on desktop, tablet, and mobile viewports.
 */
export const CHESS_PIECES: ChessPieceSpec[] = [
  {
    id: 'queen',
    kind: 'queen',
    section: 'projects',
    index: '1',
    shortcut: '1',
    label: 'Selected Work',
    pieceName: 'Queen',
    accent: '#F5B041',
    accentSoft: 'rgba(245, 176, 65, 0.28)',
    col: 1,
    row: 5,
    worldX: toWorld(1),
    worldZ: toWorld(5),
    labelY: 2.18,
    pulsePhase: 0,
    rotationY: 0,
  },
  {
    id: 'knight',
    kind: 'knight',
    section: 'clients',
    index: '2',
    shortcut: '2',
    label: 'Clients',
    pieceName: 'Knight',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.28)',
    col: 4,
    row: 6,
    worldX: toWorld(4),
    worldZ: toWorld(6),
    labelY: 2.12,
    pulsePhase: 1.25,
    rotationY: Math.PI / 4,
  },
  {
    id: 'rook',
    kind: 'rook',
    section: 'bio',
    index: '3',
    shortcut: '3',
    label: 'About',
    pieceName: 'Rook',
    accent: '#A855F7',
    accentSoft: 'rgba(168, 85, 247, 0.28)',
    col: 6,
    row: 4,
    worldX: toWorld(6),
    worldZ: toWorld(4),
    labelY: 1.88,
    pulsePhase: 2.5,
    rotationY: 0,
  },
  {
    id: 'king',
    kind: 'king',
    section: 'contact',
    index: '4',
    shortcut: '4',
    label: 'Contact',
    pieceName: 'King',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.28)',
    col: 1,
    row: 1,
    worldX: toWorld(1),
    worldZ: toWorld(1),
    labelY: 2.52,
    pulsePhase: 3.75,
    rotationY: Math.PI * 0.25,
  },
  {
    id: 'bishop',
    kind: 'bishop',
    section: 'services',
    index: '5',
    shortcut: '5',
    label: 'Capabilities',
    pieceName: 'Bishop',
    accent: '#E2E8F0',
    accentSoft: 'rgba(226, 232, 240, 0.26)',
    col: 5,
    row: 1,
    worldX: toWorld(5),
    worldZ: toWorld(1),
    labelY: 2.34,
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
