import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BLOCK_FAMILIES, BLOCK_TYPES, GRID_SIZE } from '../data/gameData';
import {
  analyzeMatches,
  applyGravityAndRefill,
  createInitialGrid,
  findValidMove,
  reshuffleGrid,
  resolvePlayerSwap,
} from '../utils/matchLogic';
import { soundEngine } from '../audio/soundEngine';
import BlockIcon from './BlockIcon';

export default function BlockPuzzleBoard({
  zoneId,
  disabled,
  resetSignal,
  onMatchEffects,
}) {
  const [grid, setGrid] = useState(() => createInitialGrid());
  const [selected, setSelected] = useState(null);
  const [poppingKeys, setPoppingKeys] = useState(() => new Set());
  const [droppingIds, setDroppingIds] = useState(() => new Set());
  const [hintKeys, setHintKeys] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [callout, setCallout] = useState(null);

  const dragStartRef = useRef(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const hintTimerRef = useRef(null);
  const resolutionRunRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      resolutionRunRef.current += 1;
      clearTimeout(hintTimerRef.current);
    };
  }, []);

  useEffect(() => {
    resolutionRunRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setSelected(null);
    setPoppingKeys(new Set());
    setDroppingIds(new Set());
    setHintKeys(new Set());
    setGrid(createInitialGrid());
  }, [resetSignal]);

  const showBanner = useCallback((text, bg = '#ff476f') => {
    setCallout({ id: Date.now() + Math.random(), text, bg });
  }, []);

  // Schedule idle hint pulse when board is ready
  useEffect(() => {
    clearTimeout(hintTimerRef.current);
    setHintKeys(new Set());
    if (busy || disabled) return;

    hintTimerRef.current = setTimeout(() => {
      if (!mountedRef.current || busyRef.current) return;
      const move = findValidMove(grid);
      if (move) {
        setHintKeys(new Set([`${move[0][0]},${move[0][1]}`, `${move[1][0]},${move[1][1]}`]));
      }
    }, 3800);

    return () => clearTimeout(hintTimerRef.current);
  }, [grid, busy, disabled]);

  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  const runResolutionCycle = useCallback(
    async (initialGrid, initialMatched, initialSpawns, initialCounts, initialSpecial) => {
      const runId = ++resolutionRunRef.current;
      busyRef.current = true;
      setBusy(true);
      setSelected(null);
      setHintKeys(new Set());

      let currentGrid = initialGrid;
      let matchedKeys = initialMatched;
      let spawns = initialSpawns;
      let countsByType = initialCounts;
      let triggeredSpecial = initialSpecial;
      let combo = 1;

      while (matchedKeys.size > 0 && mountedRef.current && resolutionRunRef.current === runId) {
        // Sound & banner feedback
        if (triggeredSpecial) {
          soundEngine.playSpecial(triggeredSpecial);
        } else {
          soundEngine.playPop(combo);
        }

        const topEntry = Object.entries(countsByType).sort((a, b) => b[1] - a[1])[0];
        const leadType = topEntry ? topEntry[0] : 'fruit';
        const fam = BLOCK_FAMILIES[leadType];

        if (triggeredSpecial === 'rainbow') {
          showBanner('🌈 RAINBOW FEVER!', 'linear-gradient(90deg,#ff476f,#ffc312,#2ed573,#1e90ff)');
        } else if (combo >= 2) {
          showBanner(`${fam.emoji} COMBO x${combo}! ${fam.powerName}!`, fam.particleColor);
        } else if (matchedKeys.size >= 4) {
          showBanner(`${fam.emoji} SUPER ${fam.powerName.toUpperCase()}!`, fam.particleColor);
        }

        onMatchEffects({
          countsByType,
          combo,
          triggeredSpecial,
          totalCleared: matchedKeys.size,
        });

        setGrid(currentGrid);
        setPoppingKeys(new Set(matchedKeys));
        await sleep(210);
        if (!mountedRef.current || resolutionRunRef.current !== runId) return;

        const { grid: dropped, droppedIds } = applyGravityAndRefill(currentGrid, matchedKeys, spawns);
        setPoppingKeys(new Set());
        setDroppingIds(droppedIds);
        currentGrid = dropped;
        setGrid(currentGrid);
        await sleep(250);
        if (!mountedRef.current || resolutionRunRef.current !== runId) return;

        setDroppingIds(new Set());
        const nextAnalysis = analyzeMatches(currentGrid);
        matchedKeys = nextAnalysis.matchedKeys;
        spawns = nextAnalysis.spawns;
        countsByType = nextAnalysis.countsByType;
        triggeredSpecial = null;
        if (matchedKeys.size > 0) {
          combo += 1;
        }
      }

      if (!mountedRef.current || resolutionRunRef.current !== runId) return;

      // Deadlock check
      if (!findValidMove(currentGrid)) {
        showBanner('🎲 Toybox Shuffle!', '#9b59b6');
        await sleep(300);
        if (!mountedRef.current || resolutionRunRef.current !== runId) return;
        currentGrid = reshuffleGrid(currentGrid);
        setGrid(currentGrid);
      }

      busyRef.current = false;
      setBusy(false);
    },
    [onMatchEffects, showBanner]
  );

  const attemptSwap = useCallback(
    async (r1, c1, r2, c2) => {
      if (busyRef.current || disabled) return;
      if (r2 < 0 || r2 >= GRID_SIZE || c2 < 0 || c2 >= GRID_SIZE) return;

      soundEngine.playSwap();
      const result = resolvePlayerSwap(grid, r1, c1, r2, c2);
      if (!result.valid) {
        soundEngine.playInvalid();
        setSelected(null);
        return;
      }

      await runResolutionCycle(
        result.swappedGrid,
        result.matchedKeys,
        result.spawns,
        result.countsByType,
        result.triggeredSpecial
      );
    },
    [grid, disabled, runResolutionCycle]
  );

  const handleTilePointerDown = (r, c, e) => {
    if (busyRef.current || disabled) return;
    soundEngine.ensureCtx();
    dragStartRef.current = {
      r,
      c,
      x: e.clientX,
      y: e.clientY,
      swiped: false,
    };
  };

  const handleTilePointerMove = (e) => {
    const start = dragStartRef.current;
    if (!start || start.swiped || busyRef.current || disabled) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) return;

    start.swiped = true;
    let nr = start.r;
    let nc = start.c;
    if (Math.abs(dx) > Math.abs(dy)) {
      nc += dx > 0 ? 1 : -1;
    } else {
      nr += dy > 0 ? 1 : -1;
    }
    dragStartRef.current = null;
    attemptSwap(start.r, start.c, nr, nc);
  };

  const handleTilePointerUp = (r, c) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start || start.swiped || busyRef.current || disabled) return;

    if (!selected) {
      setSelected([r, c]);
      return;
    }

    const [sr, sc] = selected;
    if (sr === r && sc === c) {
      setSelected(null);
      return;
    }

    if (Math.abs(sr - r) + Math.abs(sc - c) === 1) {
      attemptSwap(sr, sc, r, c);
    } else {
      setSelected([r, c]);
    }
  };

  return (
    <section className="puzzle-panel" aria-label="Block Puzzle Board">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          padding: '0 4px',
        }}
      >
        <div>
          <div style={{ fontWeight: 900, fontSize: '0.9rem' }}>
            🧩 Match Toy Blocks to Power Your Scooter!
          </div>
          <div className="puzzle-hint-sub">
            Swipe or tap 2 blocks to match 3+ · Match 4 = Rocket · L/T = Bomb · 5 = Rainbow!
          </div>
        </div>
      </div>

      <div
        className="puzzle-grid-wrap"
        onPointerMove={handleTilePointerMove}
        onPointerUp={() => {
          dragStartRef.current = null;
        }}
        onPointerLeave={() => {
          dragStartRef.current = null;
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
        }}
      >
        {callout && (
          <div
            key={callout.id}
            className="float-callout"
            style={{ background: callout.bg }}
          >
            {callout.text}
          </div>
        )}

        <div className="puzzle-grid">
          {grid.map((row, r) =>
            row.map((tile, c) => {
              const key = `${r},${c}`;
              const fam = BLOCK_FAMILIES[tile.type];
              const variant = fam.zoneVariants[zoneId] || fam.zoneVariants.orchard;
              const isSelected = selected && selected[0] === r && selected[1] === c;
              const isPopping = poppingKeys.has(key);
              const isDropping = droppingIds.has(tile.id);
              const isHint = hintKeys.has(key);
              const isRainbow = tile.special === 'rainbow';

              return (
                <button
                  key={tile.id}
                  type="button"
                  aria-label={`${fam.label} block`}
                  className={[
                    'tile-btn',
                    isSelected ? 'is-selected' : '',
                    isPopping ? 'is-popping' : '',
                    isDropping ? 'is-dropping' : '',
                    isHint ? 'is-hint' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onPointerDown={(e) => handleTilePointerDown(r, c, e)}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    handleTilePointerUp(r, c);
                  }}
                >
                  <div
                    className={`tile-cube ${isRainbow ? 'is-rainbow' : ''}`}
                    style={{
                      background: isRainbow
                        ? 'linear-gradient(135deg, #ff6b8b 0%, #ffd952 33%, #4cd97b 66%, #4ec3ff 100%)'
                        : fam.bgGradient,
                      border: `2px solid ${isRainbow ? '#ffffff' : fam.borderColor}`,
                      boxShadow: `0 4px 0 ${isRainbow ? '#6d308a' : fam.lipColor}, inset 0 -3px 0 rgba(0,0,0,0.12)`,
                    }}
                  >
                    <BlockIcon variant={variant} special={tile.special} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="legend-row">
        {BLOCK_TYPES.map((typeId) => {
          const fam = BLOCK_FAMILIES[typeId];
          return (
            <div
              key={typeId}
              className="legend-chip"
              style={{ background: fam.badgeBg, color: fam.badgeText }}
              title={`${fam.label}: ${fam.powerName}`}
            >
              <span>{fam.emoji}</span>
              <span>{fam.powerShort}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
