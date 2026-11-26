import { BLOCK_TYPES, GRID_SIZE } from '../data/gameData.js';

let nextTileId = 1;

export function makeTile(type = null, special = null) {
  const chosenType = type || BLOCK_TYPES[Math.floor(Math.random() * BLOCK_TYPES.length)];
  return {
    id: nextTileId++,
    type: chosenType,
    special,
  };
}

export function cloneGrid(grid) {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

const keyOf = (r, c) => `${r},${c}`;
const parseKey = (k) => k.split(',').map(Number);

export function createInitialGrid() {
  for (let attempt = 0; attempt < 40; attempt++) {
    const grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const forbidden = new Set();
        if (c >= 2 && grid[r][c - 1].type === grid[r][c - 2].type) {
          forbidden.add(grid[r][c - 1].type);
        }
        if (r >= 2 && grid[r - 1][c].type === grid[r - 2][c].type) {
          forbidden.add(grid[r - 1][c].type);
        }
        const allowed = BLOCK_TYPES.filter((t) => !forbidden.has(t));
        const pick = allowed[Math.floor(Math.random() * allowed.length)];
        grid[r][c] = makeTile(pick);
      }
    }
    if (findValidMove(grid)) {
      return grid;
    }
  }
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => makeTile())
  );
}

/**
 * Finds all horizontal and vertical runs >= 3, merges intersecting runs into
 * L/T groups for special spawns, and expands triggered special blocks.
 */
export function analyzeMatches(grid, pivotCells = []) {
  const hRuns = [];
  const vRuns = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const start = grid[r][c];
      if (!start || start.special === 'rainbow') {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < GRID_SIZE && grid[r][end] && grid[r][end].special !== 'rainbow' && grid[r][end].type === start.type) {
        end++;
      }
      if (end - c >= 3) {
        const cells = [];
        for (let x = c; x < end; x++) cells.push([r, x]);
        hRuns.push({ type: start.type, cells, orientation: 'h' });
      }
      c = end;
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const start = grid[r][c];
      if (!start || start.special === 'rainbow') {
        r++;
        continue;
      }
      let end = r + 1;
      while (end < GRID_SIZE && grid[end][c] && grid[end][c].special !== 'rainbow' && grid[end][c].type === start.type) {
        end++;
      }
      if (end - r >= 3) {
        const cells = [];
        for (let y = r; y < end; y++) cells.push([y, c]);
        vRuns.push({ type: start.type, cells, orientation: 'v' });
      }
      r = end;
    }
  }

  const allRuns = [...hRuns, ...vRuns];
  if (allRuns.length === 0) {
    return { matchedKeys: new Set(), spawns: [], countsByType: {} };
  }

  // Group intersecting runs of the same type to detect 5-in-line, L/T bombs, and 4-in-line rockets.
  const used = new Array(allRuns.length).fill(false);
  const groups = [];

  for (let i = 0; i < allRuns.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const queue = [allRuns[i]];
    const groupRuns = [allRuns[i]];
    const cellSet = new Set(allRuns[i].cells.map(([r, c]) => keyOf(r, c)));

    while (queue.length > 0) {
      const cur = queue.shift();
      for (let j = 0; j < allRuns.length; j++) {
        if (used[j] || allRuns[j].type !== cur.type) continue;
        const overlaps = allRuns[j].cells.some(([r, c]) => cellSet.has(keyOf(r, c)));
        if (overlaps) {
          used[j] = true;
          queue.push(allRuns[j]);
          groupRuns.push(allRuns[j]);
          allRuns[j].cells.forEach(([r, c]) => cellSet.add(keyOf(r, c)));
        }
      }
    }
    groups.push({ type: allRuns[i].type, runs: groupRuns, cellSet });
  }

  const matchedKeys = new Set();
  const spawns = [];
  const pivotSet = new Set(pivotCells.map(([r, c]) => keyOf(r, c)));

  for (const g of groups) {
    g.cellSet.forEach((k) => matchedKeys.add(k));
    const maxLineLen = Math.max(...g.runs.map((r) => r.cells.length));
    const hasH = g.runs.some((r) => r.orientation === 'h');
    const hasV = g.runs.some((r) => r.orientation === 'v');

    let spawnSpecial = null;
    if (maxLineLen >= 5) {
      spawnSpecial = 'rainbow';
    } else if (hasH && hasV) {
      spawnSpecial = 'bomb';
    } else if (maxLineLen === 4) {
      spawnSpecial = g.runs[0].orientation === 'h' ? 'col' : 'row';
    }

    if (spawnSpecial) {
      // Pick pivot cell if inside this group, otherwise intersection or middle cell
      const arr = Array.from(g.cellSet);
      let chosenKey = arr.find((k) => pivotSet.has(k));
      if (!chosenKey && hasH && hasV) {
        const hSet = new Set(g.runs.find((r) => r.orientation === 'h').cells.map(([r, c]) => keyOf(r, c)));
        chosenKey = g.runs
          .find((r) => r.orientation === 'v')
          .cells.map(([r, c]) => keyOf(r, c))
          .find((k) => hSet.has(k));
      }
      if (!chosenKey) {
        chosenKey = arr[Math.floor(arr.length / 2)];
      }
      const [sr, sc] = parseKey(chosenKey);
      spawns.push({
        r: sr,
        c: sc,
        type: g.type,
        special: spawnSpecial,
      });
    }
  }

  expandSpecialChain(grid, matchedKeys);

  const countsByType = countMatchedTypes(grid, matchedKeys);
  return { matchedKeys, spawns, countsByType };
}

export function expandSpecialChain(grid, clearedKeys) {
  const triggered = new Set();
  const queue = Array.from(clearedKeys);

  while (queue.length > 0) {
    const k = queue.shift();
    if (triggered.has(k)) continue;
    triggered.add(k);

    const [r, c] = parseKey(k);
    const tile = grid[r]?.[c];
    if (!tile || !tile.special) continue;

    const addCell = (nr, nc) => {
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return;
      const nk = keyOf(nr, nc);
      if (!clearedKeys.has(nk)) {
        clearedKeys.add(nk);
        queue.push(nk);
      }
    };

    if (tile.special === 'row') {
      for (let cc = 0; cc < GRID_SIZE; cc++) addCell(r, cc);
    } else if (tile.special === 'col') {
      for (let rr = 0; rr < GRID_SIZE; rr++) addCell(rr, c);
    } else if (tile.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          addCell(r + dr, c + dc);
        }
      }
    } else if (tile.special === 'rainbow') {
      // Clears all blocks of the most abundant remaining type
      const freq = {};
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const t = grid[rr][cc];
          if (t && t.special !== 'rainbow') {
            freq[t.type] = (freq[t.type] || 0) + 1;
          }
        }
      }
      const topType = Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (topType) {
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            if (grid[rr][cc]?.type === topType) addCell(rr, cc);
          }
        }
      }
    }
  }
}

function countMatchedTypes(grid, matchedKeys) {
  const counts = {};
  for (const k of matchedKeys) {
    const [r, c] = parseKey(k);
    const tile = grid[r]?.[c];
    if (tile) {
      counts[tile.type] = (counts[tile.type] || 0) + 1;
    }
  }
  return counts;
}

/**
 * Resolves a player swap between (r1, c1) and (r2, c2).
 * Supports normal matches, Rainbow swaps, and Special+Special combos.
 */
export function resolvePlayerSwap(grid, r1, c1, r2, c2) {
  if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) {
    return { valid: false };
  }

  const next = cloneGrid(grid);
  const a = next[r1][c1];
  const b = next[r2][c2];
  if (!a || !b) return { valid: false };

  next[r1][c1] = b;
  next[r2][c2] = a;

  const swappedA = next[r1][c1];
  const swappedB = next[r2][c2];

  // Special case 1: Rainbow + Rainbow clears the entire board
  if (swappedA.special === 'rainbow' && swappedB.special === 'rainbow') {
    const matchedKeys = new Set();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) matchedKeys.add(keyOf(r, c));
    }
    return {
      valid: true,
      swappedGrid: next,
      matchedKeys,
      spawns: [],
      countsByType: countMatchedTypes(next, matchedKeys),
      triggeredSpecial: 'rainbow',
    };
  }

  // Special case 2: One block is Rainbow -> clear all blocks of the partner's type
  if (swappedA.special === 'rainbow' || swappedB.special === 'rainbow') {
    const targetType = swappedA.special === 'rainbow' ? swappedB.type : swappedA.type;
    const matchedKeys = new Set([keyOf(r1, c1), keyOf(r2, c2)]);
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (next[r][c]?.type === targetType) {
          matchedKeys.add(keyOf(r, c));
        }
      }
    }
    expandSpecialChain(next, matchedKeys);
    return {
      valid: true,
      swappedGrid: next,
      matchedKeys,
      spawns: [],
      countsByType: countMatchedTypes(next, matchedKeys),
      triggeredSpecial: 'rainbow',
    };
  }

  // Special case 3: Both are special blocks (Rocket/Bomb combo!)
  if (swappedA.special && swappedB.special) {
    const matchedKeys = new Set([keyOf(r1, c1), keyOf(r2, c2)]);
    if (swappedA.special === 'bomb' || swappedB.special === 'bomb') {
      // Cross + 3x3 mega blast centered on (r2, c2)
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r2 + dr;
          const cc = c2 + dc;
          if (rr >= 0 && rr < GRID_SIZE && cc >= 0 && cc < GRID_SIZE) {
            matchedKeys.add(keyOf(rr, cc));
          }
        }
      }
      for (let i = 0; i < GRID_SIZE; i++) {
        matchedKeys.add(keyOf(r2, i));
        matchedKeys.add(keyOf(i, c2));
      }
    } else {
      // Rocket + Rocket -> full row & column blast
      for (let i = 0; i < GRID_SIZE; i++) {
        matchedKeys.add(keyOf(r2, i));
        matchedKeys.add(keyOf(i, c2));
      }
    }
    expandSpecialChain(next, matchedKeys);
    return {
      valid: true,
      swappedGrid: next,
      matchedKeys,
      spawns: [],
      countsByType: countMatchedTypes(next, matchedKeys),
      triggeredSpecial: 'bomb',
    };
  }

  const analysis = analyzeMatches(next, [
    [r1, c1],
    [r2, c2],
  ]);

  if (analysis.matchedKeys.size === 0) {
    return { valid: false };
  }

  let triggeredSpecial = null;
  for (const k of analysis.matchedKeys) {
    const [rr, cc] = parseKey(k);
    if (next[rr][cc]?.special) {
      triggeredSpecial = next[rr][cc].special;
      break;
    }
  }

  return {
    valid: true,
    swappedGrid: next,
    ...analysis,
    triggeredSpecial,
  };
}

export function applyGravityAndRefill(grid, matchedKeys, spawns = []) {
  const next = cloneGrid(grid);

  for (const k of matchedKeys) {
    const [r, c] = parseKey(k);
    next[r][c] = null;
  }

  for (const sp of spawns) {
    next[sp.r][sp.c] = makeTile(sp.type, sp.special);
  }

  const droppedIds = new Set();

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (next[r][c] !== null) {
        const tile = next[r][c];
        next[writeRow][c] = tile;
        if (writeRow !== r) {
          droppedIds.add(tile.id);
          next[r][c] = null;
        }
        writeRow--;
      }
    }
    while (writeRow >= 0) {
      const fresh = makeTile();
      next[writeRow][c] = fresh;
      droppedIds.add(fresh.id);
      writeRow--;
    }
  }

  return { grid: next, droppedIds };
}

export function findValidMove(grid) {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const neighbors = [
        [r, c + 1],
        [r + 1, c],
      ];
      for (const [nr, nc] of neighbors) {
        if (nr < GRID_SIZE && nc < GRID_SIZE) {
          const res = resolvePlayerSwap(grid, r, c, nr, nc);
          if (res.valid) {
            return [
              [r, c],
              [nr, nc],
            ];
          }
        }
      }
    }
  }
  return null;
}

export function reshuffleGrid(grid) {
  const specials = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c]?.special) {
        specials.push(grid[r][c]);
      }
    }
  }
  const fresh = createInitialGrid();
  specials.slice(0, 4).forEach((sp, idx) => {
    const r = (idx * 2 + 1) % GRID_SIZE;
    const c = (idx * 3 + 2) % GRID_SIZE;
    fresh[r][c] = { ...sp };
  });
  if (analyzeMatches(fresh).matchedKeys.size > 0 || !findValidMove(fresh)) {
    return createInitialGrid();
  }
  return fresh;
}
