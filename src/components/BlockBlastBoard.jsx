import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BLOCK_FAMILIES } from '../data/gameData';
import { soundEngine } from '../audio/soundEngine';
import {
  BLAST_GRID_SIZE,
  canPlacePiece,
  createEmptyBlastGrid,
  generateBlastTray,
  hasAnyMove,
  placePieceAndBlast,
  previewLineClears,
} from '../utils/blockBlastLogic';
import BlockIcon from './BlockIcon';

function MiniShapeGrid({ piece, cellSize = 11 }) {
  const cellSet = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
  const fam = BLOCK_FAMILIES[piece.type];

  return (
    <div
      className="blast-mini-shape"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${piece.cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${piece.rows}, ${cellSize}px)`,
        gap: 2,
      }}
    >
      {Array.from({ length: piece.rows }, (_, r) =>
        Array.from({ length: piece.cols }, (__, c) => {
          const filled = cellSet.has(`${r},${c}`);
          return (
            <div
              key={`${r}-${c}`}
              className={filled ? 'blast-mini-cell filled' : 'blast-mini-cell empty'}
              style={
                filled
                  ? {
                      background: fam.bgGradient,
                      borderColor: fam.borderColor,
                      boxShadow: `0 2px 0 ${fam.lipColor}`,
                    }
                  : undefined
              }
            />
          );
        })
      )}
    </div>
  );
}

export default function BlockBlastBoard({
  zoneId,
  disabled,
  resetSignal,
  onMatchEffects,
  onBoardJammed,
}) {
  const [grid, setGrid] = useState(() => createEmptyBlastGrid());
  const [tray, setTray] = useState(() => generateBlastTray(createEmptyBlastGrid()));
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [streak, setStreak] = useState(0);
  const [clearingKeys, setClearingKeys] = useState(() => new Set());
  const [callout, setCallout] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [hoverTarget, setHoverTarget] = useState(null);

  const gridRef = useRef(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const runIdRef = useRef(0);
  const dragRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    runIdRef.current += 1;
    busyRef.current = false;
    const fresh = createEmptyBlastGrid();
    setGrid(fresh);
    setTray(generateBlastTray(fresh));
    setSelectedIdx(null);
    setStreak(0);
    setClearingKeys(new Set());
    setCallout(null);
    setDragState(null);
    setHoverTarget(null);
    dragRef.current = null;
  }, [resetSignal]);

  const showBanner = useCallback((text, bg = '#ff476f') => {
    setCallout({ id: Date.now() + Math.random(), text, bg });
  }, []);

  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  const computeGridTarget = useCallback((clientX, clientY, piece, isTouch) => {
    const el = gridRef.current;
    if (!el || !piece) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const liftPx = isTouch ? 48 : 0;
    const pointerY = clientY - liftPx;
    const cellW = rect.width / BLAST_GRID_SIZE;
    const cellH = rect.height / BLAST_GRID_SIZE;

    // Anchor piece by its center so placement feels intuitive
    const topLeftX = clientX - ((piece.cols - 1) * cellW) / 2;
    const topLeftY = pointerY - ((piece.rows - 1) * cellH) / 2;

    const col = Math.round((topLeftX - rect.left) / cellW);
    const row = Math.round((topLeftY - rect.top) / cellH);

    if (
      row < -1 ||
      col < -1 ||
      row > BLAST_GRID_SIZE ||
      col > BLAST_GRID_SIZE
    ) {
      return null;
    }
    return { row, col };
  }, []);

  const commitPlacement = useCallback(
    async (pieceIdx, topRow, leftCol) => {
      if (busyRef.current || disabled) return false;
      const piece = tray[pieceIdx];
      if (!piece || !canPlacePiece(grid, piece, topRow, leftCol)) {
        soundEngine.playInvalid();
        return false;
      }

      const runId = ++runIdRef.current;
      busyRef.current = true;
      setSelectedIdx(null);
      setHoverTarget(null);

      const res = placePieceAndBlast(grid, piece, topRow, leftCol);
      const nextStreak = res.linesCleared > 0 ? streak + 1 : 0;
      setStreak(nextStreak);

      soundEngine.playSwap();

      let workingGrid = res.placedGrid;
      if (res.linesCleared > 0) {
        setGrid(res.placedGrid);
        setClearingKeys(res.clearedKeys);

        const topType =
          Object.entries(res.countsByType).sort((a, b) => b[1] - a[1])[0]?.[0] || res.placedType;
        const fam = BLOCK_FAMILIES[topType];

        if (res.linesCleared >= 3) {
          soundEngine.playSpecial('rainbow');
          showBanner(
            `🌈 ${res.linesCleared}x MEGA BLAST!`,
            'linear-gradient(90deg,#ff476f,#ffc312,#2ed573,#1e90ff)'
          );
        } else if (res.linesCleared === 2 || nextStreak >= 2) {
          soundEngine.playSpecial('bomb');
          showBanner(
            `${fam.emoji} ${res.linesCleared} LINES · STREAK x${Math.max(2, nextStreak)}!`,
            fam.particleColor
          );
        } else {
          soundEngine.playPop(1);
          showBanner(`${fam.emoji} LINE BLAST! ${fam.powerName}!`, fam.particleColor);
        }

        // Trigger Scooty powers immediately on blast
        const blastCounts = { ...res.countsByType };
        blastCounts[res.placedType] = Math.max(blastCounts[res.placedType] || 0, 1);
        onMatchEffects({
          countsByType: blastCounts,
          combo: Math.max(1, res.linesCleared + (nextStreak > 1 ? 1 : 0)),
          triggeredSpecial:
            res.linesCleared >= 3 ? 'rainbow' : res.linesCleared === 2 ? 'bomb' : null,
          totalCleared: res.totalCleared,
          placedCount: res.placedCount,
          linesCleared: res.linesCleared,
        });

        await sleep(220);
        if (!mountedRef.current || runIdRef.current !== runId) return true;

        workingGrid = res.finalGrid;
        setClearingKeys(new Set());
        setGrid(workingGrid);
      } else {
        // Placing a block still awards score & small fever charge on Scooty
        setGrid(workingGrid);
        onMatchEffects({
          countsByType: { [res.placedType]: 0 },
          combo: 1,
          triggeredSpecial: null,
          totalCleared: 0,
          placedCount: res.placedCount,
          linesCleared: 0,
        });
      }

      // Consume piece and refill tray when all 3 are used
      let nextTray = tray.map((p, idx) => (idx === pieceIdx ? null : p));
      if (nextTray.every((p) => p === null)) {
        nextTray = generateBlastTray(workingGrid);
      }
      setTray(nextTray);

      // Check for jammed board (no remaining pieces can fit anywhere)
      if (!hasAnyMove(workingGrid, nextTray)) {
        showBanner('💥 NO SPACE! SHIELD RESET!', '#ff476f');
        await sleep(420);
        if (!mountedRef.current || runIdRef.current !== runId) return true;
        const clearedBoard = createEmptyBlastGrid();
        setGrid(clearedBoard);
        setTray(generateBlastTray(clearedBoard));
        setStreak(0);
        onBoardJammed?.();
      }

      busyRef.current = false;
      return true;
    },
    [disabled, grid, onBoardJammed, onMatchEffects, showBanner, streak, tray]
  );

  // Global pointer tracking while dragging a piece
  useEffect(() => {
    const onMove = (e) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      if (!cur.moved && dist > 6) {
        cur.moved = true;
      }
      const nextDrag = {
        ...cur,
        x: e.clientX,
        y: e.clientY,
      };
      dragRef.current = nextDrag;
      setDragState(nextDrag);

      const target = computeGridTarget(e.clientX, e.clientY, cur.piece, cur.isTouch);
      setHoverTarget(target ? { ...target, pieceIdx: cur.idx } : null);
    };

    const onUp = (e) => {
      const cur = dragRef.current;
      if (!cur) return;
      dragRef.current = null;
      setDragState(null);

      if (cur.moved) {
        const target = computeGridTarget(e.clientX, e.clientY, cur.piece, cur.isTouch);
        setHoverTarget(null);
        if (target) {
          commitPlacement(cur.idx, target.row, target.col);
        }
      } else {
        // Short tap selects/toggles piece for tap-to-place mode
        setHoverTarget(null);
        setSelectedIdx((prev) => (prev === cur.idx ? null : cur.idx));
        soundEngine.playTick();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [commitPlacement, computeGridTarget]);

  const handleTrayPointerDown = (idx, piece, e) => {
    if (!piece || busyRef.current || disabled) return;
    e.preventDefault();
    e.stopPropagation();
    soundEngine.ensureCtx();
    const isTouch = e.pointerType === 'touch';
    const nextDrag = {
      idx,
      piece,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      isTouch,
      moved: false,
    };
    dragRef.current = nextDrag;
    setDragState(nextDrag);
  };

  const handleBoardCellClick = (r, c) => {
    if (busyRef.current || disabled || selectedIdx === null) return;
    const piece = tray[selectedIdx];
    if (!piece) return;
    const topRow = Math.max(0, Math.min(BLAST_GRID_SIZE - piece.rows, r - Math.floor((piece.rows - 1) / 2)));
    const leftCol = Math.max(0, Math.min(BLAST_GRID_SIZE - piece.cols, c - Math.floor((piece.cols - 1) / 2)));
    if (canPlacePiece(grid, piece, topRow, leftCol)) {
      commitPlacement(selectedIdx, topRow, leftCol);
      return;
    }
    if (canPlacePiece(grid, piece, r, c)) {
      commitPlacement(selectedIdx, r, c);
      return;
    }
    // Check aligning any occupied block in piece with (r, c)
    for (const [dr, dc] of piece.cells) {
      const tr = r - dr;
      const tc = c - dc;
      if (canPlacePiece(grid, piece, tr, tc)) {
        commitPlacement(selectedIdx, tr, tc);
        return;
      }
    }
    soundEngine.playInvalid();
  };

  const previewInfo = useMemo(() => {
    if (!hoverTarget) {
      return { valid: false, previewKeys: new Set(), blastKeys: new Set() };
    }
    const piece = tray[hoverTarget.pieceIdx];
    if (!piece) return { valid: false, previewKeys: new Set(), blastKeys: new Set() };
    return previewLineClears(grid, piece, hoverTarget.row, hoverTarget.col);
  }, [grid, hoverTarget, tray]);

  const activeDragPiece = dragState?.moved ? dragState.piece : null;
  const activeDragFam = activeDragPiece ? BLOCK_FAMILIES[activeDragPiece.type] : null;

  return (
    <section className="blast-overlay-card" aria-label="Block Blast Mix Board">
      <div className="blast-header-row">
        <span className="blast-title">⚡ Block Blast × Scooty</span>
        <span className="blast-sub">
          {streak > 1 ? `🔥 Streak x${streak}` : 'Drag blocks · Blast lines to boost!'}
        </span>
      </div>

      <div className="blast-grid-frame">
        {callout && (
          <div key={callout.id} className="float-callout" style={{ background: callout.bg }}>
            {callout.text}
          </div>
        )}

        <div ref={gridRef} className="blast-grid-8x8">
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r},${c}`;
              const isClearing = clearingKeys.has(key);
              const isPreview = previewInfo.valid && previewInfo.previewKeys.has(key);
              const isWillBlast = previewInfo.valid && previewInfo.blastKeys.has(key);
              const previewType = activeDragPiece?.type || (selectedIdx !== null ? tray[selectedIdx]?.type : null);
              const displayType = cell?.type || (isPreview ? previewType : null);
              const fam = displayType ? BLOCK_FAMILIES[displayType] : null;
              const variant = fam ? fam.zoneVariants[zoneId] || fam.zoneVariants.orchard : null;

              return (
                <button
                  key={key}
                  type="button"
                  aria-label={cell ? `${fam.label} block` : 'Empty slot'}
                  onClick={() => handleBoardCellClick(r, c)}
                  className={[
                    'blast-cell',
                    cell ? 'is-filled' : 'is-empty',
                    isClearing ? 'is-clearing' : '',
                    isPreview ? 'is-preview' : '',
                    isWillBlast ? 'is-will-blast' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {(cell || isPreview) && fam && (
                    <div
                      className="blast-cube"
                      style={{
                        background: fam.bgGradient,
                        borderColor: isWillBlast ? '#ffffff' : fam.borderColor,
                        boxShadow: `0 2px 0 ${fam.lipColor}`,
                        opacity: isPreview && !cell ? 0.65 : 1,
                      }}
                    >
                      <BlockIcon variant={variant} special={null} />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="blast-tray" aria-label="Block Pieces Tray">
        {tray.map((piece, idx) => {
          const isDraggingThis = dragState?.moved && dragState.idx === idx;
          const isSelected = selectedIdx === idx;
          const fam = piece ? BLOCK_FAMILIES[piece.type] : null;
          return (
            <div
              key={piece ? piece.uid : `empty-${idx}`}
              className={`blast-tray-slot ${isSelected ? 'is-selected' : ''} ${!piece ? 'is-used' : ''}`}
              onPointerDown={(e) => handleTrayPointerDown(idx, piece, e)}
            >
              {piece ? (
                <div style={{ opacity: isDraggingThis ? 0.25 : 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <MiniShapeGrid piece={piece} cellSize={10} />
                  <span className="blast-tray-tag" style={{ color: fam.badgeText }}>
                    {fam.emoji}
                  </span>
                </div>
              ) : (
                <span style={{ opacity: 0.25, fontSize: '0.75rem' }}>✓</span>
              )}
            </div>
          );
        })}
      </div>

      {activeDragPiece && activeDragFam && (
        <div
          className="blast-drag-ghost"
          style={{
            left: dragState.x,
            top: dragState.y - (dragState.isTouch ? 48 : 0),
          }}
        >
          <MiniShapeGrid piece={activeDragPiece} cellSize={24} />
        </div>
      )}
    </section>
  );
}
