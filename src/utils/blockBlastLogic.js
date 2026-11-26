import { BLOCK_TYPES } from '../data/gameData.js';

export const BLAST_GRID_SIZE = 8;

// Classic Block Blast polyomino shapes (each entry is array of [dr, dc] offsets)
export const BLAST_SHAPES = [
  // Singles & lines
  { id: 'dot', cells: [[0, 0]], weight: 4 },
  { id: 'h2', cells: [[0, 0], [0, 1]], weight: 7 },
  { id: 'v2', cells: [[0, 0], [1, 0]], weight: 7 },
  { id: 'h3', cells: [[0, 0], [0, 1], [0, 2]], weight: 8 },
  { id: 'v3', cells: [[0, 0], [1, 0], [2, 0]], weight: 8 },
  { id: 'h4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], weight: 5 },
  { id: 'v4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], weight: 5 },
  { id: 'h5', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], weight: 3 },
  { id: 'v5', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], weight: 3 },

  // Squares
  { id: 'sq2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], weight: 8 },
  { id: 'sq3', cells: [
    [0, 0], [0, 1], [0, 2],
    [1, 0], [1, 1], [1, 2],
    [2, 0], [2, 1], [2, 2],
  ], weight: 2 },

  // Small 3-cell corners
  { id: 'c_tl', cells: [[0, 0], [0, 1], [1, 0]], weight: 6 },
  { id: 'c_tr', cells: [[0, 0], [0, 1], [1, 1]], weight: 6 },
  { id: 'c_bl', cells: [[0, 0], [1, 0], [1, 1]], weight: 6 },
  { id: 'c_br', cells: [[0, 1], [1, 0], [1, 1]], weight: 6 },

  // 4-cell L shapes
  { id: 'l1', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], weight: 4 },
  { id: 'l2', cells: [[0, 1], [1, 1], [2, 1], [2, 0]], weight: 4 },
  { id: 'l3', cells: [[0, 0], [0, 1], [0, 2], [1, 0]], weight: 4 },
  { id: 'l4', cells: [[0, 0], [0, 1], [0, 2], [1, 2]], weight: 4 },

  // T & Z shapes
  { id: 't1', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], weight: 4 },
  { id: 't2', cells: [[0, 1], [1, 0], [1, 1], [1, 2]], weight: 4 },
  { id: 'z1', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], weight: 3 },
  { id: 's1', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], weight: 3 },
];

let nextPieceUid = 1;

export function createEmptyBlastGrid() {
  return Array.from({ length: BLAST_GRID_SIZE }, () => Array(BLAST_GRID_SIZE).fill(null));
}

function getShapeBounds(cells) {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

function pickWeightedShape(filterFn = null) {
  const pool = filterFn ? BLAST_SHAPES.filter(filterFn) : BLAST_SHAPES;
  const total = pool.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (const shape of pool) {
    roll -= shape.weight;
    if (roll <= 0) return shape;
  }
  return pool[0];
}

function makePiece(shape, type = null) {
  const bounds = getShapeBounds(shape.cells);
  return {
    uid: `bp-${nextPieceUid++}`,
    shapeId: shape.id,
    cells: shape.cells,
    rows: bounds.rows,
    cols: bounds.cols,
    type: type || BLOCK_TYPES[Math.floor(Math.random() * BLOCK_TYPES.length)],
  };
}

export function canPlacePiece(grid, piece, topRow, leftCol) {
  if (!piece) return false;
  for (const [dr, dc] of piece.cells) {
    const r = topRow + dr;
    const c = leftCol + dc;
    if (r < 0 || r >= BLAST_GRID_SIZE || c < 0 || c >= BLAST_GRID_SIZE) {
      return false;
    }
    if (grid[r][c] !== null) {
      return false;
    }
  }
  return true;
}

export function findAnyValidPlacement(grid, piece) {
  if (!piece) return null;
  for (let r = 0; r <= BLAST_GRID_SIZE - piece.rows; r++) {
    for (let c = 0; c <= BLAST_GRID_SIZE - piece.cols; c++) {
      if (canPlacePiece(grid, piece, r, c)) {
        return [r, c];
      }
    }
  }
  return null;
}

export function hasAnyMove(grid, tray) {
  return tray.some((piece) => piece && findAnyValidPlacement(grid, piece) !== null);
}

/**
 * Generates 3 new tray pieces, guaranteeing at least one piece fits on the
 * current grid whenever the grid has any free cell at all.
 */
export function generateBlastTray(grid) {
  const tray = [
    makePiece(pickWeightedShape()),
    makePiece(pickWeightedShape()),
    makePiece(pickWeightedShape()),
  ];

  if (!hasAnyMove(grid, tray)) {
    const fittingShapes = BLAST_SHAPES.filter((shape) => {
      const probe = makePiece(shape);
      return findAnyValidPlacement(grid, probe) !== null;
    });
    if (fittingShapes.length > 0) {
      const chosen = fittingShapes[Math.floor(Math.random() * fittingShapes.length)];
      tray[Math.floor(Math.random() * tray.length)] = makePiece(chosen);
    }
  }

  return tray;
}

/**
 * Computes ghost preview cells AND which rows/cols will blast if dropped here.
 */
export function previewLineClears(grid, piece, topRow, leftCol) {
  if (!canPlacePiece(grid, piece, topRow, leftCol)) {
    return { valid: false, previewKeys: new Set(), blastKeys: new Set(), clearedRows: [], clearedCols: [] };
  }

  const previewKeys = new Set();
  const temp = grid.map((row) => row.slice());
  for (const [dr, dc] of piece.cells) {
    const r = topRow + dr;
    const c = leftCol + dc;
    temp[r][c] = { type: piece.type };
    previewKeys.add(`${r},${c}`);
  }

  const clearedRows = [];
  for (let r = 0; r < BLAST_GRID_SIZE; r++) {
    if (temp[r].every((cell) => cell !== null)) clearedRows.push(r);
  }

  const clearedCols = [];
  for (let c = 0; c < BLAST_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BLAST_GRID_SIZE; r++) {
      if (temp[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) clearedCols.push(c);
  }

  const blastKeys = new Set();
  for (const r of clearedRows) {
    for (let c = 0; c < BLAST_GRID_SIZE; c++) blastKeys.add(`${r},${c}`);
  }
  for (const c of clearedCols) {
    for (let r = 0; r < BLAST_GRID_SIZE; r++) blastKeys.add(`${r},${c}`);
  }

  return { valid: true, previewKeys, blastKeys, clearedRows, clearedCols };
}

/**
 * Places piece onto grid, detects full rows & columns, clears them, and
 * returns detailed counts per family type for Scooty power-up integration.
 */
export function placePieceAndBlast(grid, piece, topRow, leftCol) {
  const placedGrid = grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  for (const [dr, dc] of piece.cells) {
    placedGrid[topRow + dr][leftCol + dc] = {
      type: piece.type,
      id: `${piece.uid}-${dr}-${dc}`,
    };
  }

  const clearedRows = [];
  for (let r = 0; r < BLAST_GRID_SIZE; r++) {
    if (placedGrid[r].every((cell) => cell !== null)) clearedRows.push(r);
  }

  const clearedCols = [];
  for (let c = 0; c < BLAST_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BLAST_GRID_SIZE; r++) {
      if (placedGrid[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) clearedCols.push(c);
  }

  const clearedKeys = new Set();
  for (const r of clearedRows) {
    for (let c = 0; c < BLAST_GRID_SIZE; c++) clearedKeys.add(`${r},${c}`);
  }
  for (const c of clearedCols) {
    for (let r = 0; r < BLAST_GRID_SIZE; r++) clearedKeys.add(`${r},${c}`);
  }

  const countsByType = {};
  for (const key of clearedKeys) {
    const [r, c] = key.split(',').map(Number);
    const cell = placedGrid[r][c];
    if (cell) {
      countsByType[cell.type] = (countsByType[cell.type] || 0) + 1;
    }
  }

  const finalGrid = placedGrid.map((row) => row.slice());
  for (const key of clearedKeys) {
    const [r, c] = key.split(',').map(Number);
    finalGrid[r][c] = null;
  }

  return {
    placedGrid,
    finalGrid,
    clearedRows,
    clearedCols,
    clearedKeys,
    countsByType,
    totalCleared: clearedKeys.size,
    linesCleared: clearedRows.length + clearedCols.length,
    placedCount: piece.cells.length,
    placedType: piece.type,
  };
}
