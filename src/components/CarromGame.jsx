import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { GAME_LEVELS } from '../data/levelConfig';
import { soundEngine } from '../audio/soundEngine';

// Dino and Animal Striker & Coin themes
const DINO_AVATARS = [
  { id: 'trex', name: 'T-Rex Rexy', emoji: '🦖', color: '#ff5c7c' },
  { id: 'raptor', name: 'Raptor Speed', emoji: '🦕', color: '#4dd0e1' },
  { id: 'trike', name: 'Tricera Horn', emoji: '🦏', color: '#ffd54f' },
  { id: 'croc', name: 'Dino Croc', emoji: '🐊', color: '#81c784' },
];

export default function CarromGame({
  level = 1,
  onLevelComplete,
  onAddCoins,
  onBackToLobby,
}) {
  const canvasRef = useRef(null);
  const [mode, setMode] = useState('aim'); // 'aim' or 'flick'
  const [playersMode, setPlayersMode] = useState('pass'); // 'ai' | 'pass' | 'online'
  const [roomCode, setRoomCode] = useState(() => `TOY-${Math.floor(1000 + Math.random() * 9000)}`);
  const [joinInput, setJoinInput] = useState('');
  const [onlineStatus, setOnlineStatus] = useState('');
  const channelRef = useRef(null);
  const [turn, setTurn] = useState(1); // 1 = P1, 2 = P2 or AI
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [p1Avatar, setP1Avatar] = useState(DINO_AVATARS[0]);
  const [p2Avatar, setP2Avatar] = useState(DINO_AVATARS[1]);
  const [statusMsg, setStatusMsg] = useState('Drag striker to position, then aim & shoot!');
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(level);
  const [strikerX, setStrikerX] = useState(250);

  const levelCfg = useMemo(() => GAME_LEVELS.carrom.getConfig(currentLevel), [currentLevel]);
  const aiTimeoutRef = useRef(null);

  // Game state stored in ref for 60fps canvas performance
  const stateRef = useRef({
    striker: { x: 250, y: 410, vx: 0, vy: 0, r: 18, isPlaced: false, isMoving: false },
    coins: [],
    pockets: [
      { x: 38, y: 38, r: 24 },
      { x: 462, y: 38, r: 24 },
      { x: 38, y: 462, r: 24 },
      { x: 462, y: 462, r: 24 },
    ],
    drag: { active: false, startX: 0, startY: 0, currX: 0, currY: 0 },
    strikerBaselineY: 410,
    strikerXRange: [120, 380],
    isSimulating: false,
    turn: 1,
    scores: { p1: 0, p2: 0 },
  });

  // Initialize coins layout
  const resetBoard = useCallback((lvl) => {
    const coins = [];
    const cx = 250;
    const cy = 250;
    const rCoin = 13;

    // Center Queen (Golden Dino Egg)
    coins.push({
      id: 'queen',
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      r: rCoin,
      type: 'queen',
      emoji: '🥚',
      color: '#ffd700',
      points: 3,
      inPocket: false,
    });

    // Ring of 8 coins (4 herbivore green, 4 carnivore red)
    const ringRadius = 32;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const isRed = i % 2 === 0;
      coins.push({
        id: `coin-${i}`,
        x: cx + Math.cos(angle) * ringRadius,
        y: cy + Math.sin(angle) * ringRadius,
        vx: 0,
        vy: 0,
        r: rCoin,
        type: isRed ? 'carnivore' : 'herbivore',
        emoji: isRed ? '🍖' : '🌿',
        color: isRed ? '#ff4d6d' : '#2ec4b6',
        points: isRed ? 2 : 1,
        inPocket: false,
      });
    }

    stateRef.current.coins = coins;
    stateRef.current.striker.x = 250;
    stateRef.current.striker.y = 410;
    stateRef.current.striker.vx = 0;
    stateRef.current.striker.vy = 0;
    stateRef.current.striker.isMoving = false;
    stateRef.current.isSimulating = false;
    stateRef.current.turn = 1;
    stateRef.current.scores = { p1: 0, p2: 0 };
    clearTimeout(aiTimeoutRef.current);
    aiTimeoutRef.current = null;
    setTurn(1);
    setStrikerX(250);
    setScores({ p1: 0, p2: 0 });
    setGameOver(false);
    setStatusMsg(`Level ${lvl}: Score ${levelCfg.coinTarget} points to win!`);
  }, [levelCfg.coinTarget]);

  useEffect(() => {
    resetBoard(currentLevel);
  }, [currentLevel, resetBoard]);

  useEffect(() => () => clearTimeout(aiTimeoutRef.current), []);

  // Main 60fps render & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const friction = levelCfg.friction;

    const loop = () => {
      const state = stateRef.current;
      const { striker, coins, pockets, drag } = state;

      // Physics update (skip when paused)
      let moving = !paused && Math.hypot(striker.vx, striker.vy) > 0.15;
      if (!paused) {
        striker.x += striker.vx;
        striker.y += striker.vy;
        striker.vx *= friction;
        striker.vy *= friction;

      // Board wall bounce for striker
      const minX = 28 + striker.r;
      const maxX = 472 - striker.r;
      const minY = 28 + striker.r;
      const maxY = 472 - striker.r;
      if (striker.x < minX) { striker.x = minX; striker.vx *= -0.85; }
      if (striker.x > maxX) { striker.x = maxX; striker.vx *= -0.85; }
      if (striker.y < minY) { striker.y = minY; striker.vy *= -0.85; }
      if (striker.y > maxY) { striker.y = maxY; striker.vy *= -0.85; }

      // Pocket check for striker (foul)
      for (const p of pockets) {
        if (Math.hypot(striker.x - p.x, striker.y - p.y) < p.r) {
          striker.vx = 0;
          striker.vy = 0;
          striker.x = 250;
          striker.y = 410;
          soundEngine.playSplat();
          setStatusMsg('Striker pocketed! (Foul - turn passes)');
        }
      }

      // Coins physics & collisions
      coins.forEach((c) => {
        if (c.inPocket) return;

        if (Math.hypot(c.vx, c.vy) > 0.1) moving = true;
        c.x += c.vx;
        c.y += c.vy;
        c.vx *= friction;
        c.vy *= friction;

        // Wall collisions
        const cMinX = 28 + c.r;
        const cMaxX = 472 - c.r;
        const cMinY = 28 + c.r;
        const cMaxY = 472 - c.r;
        if (c.x < cMinX) { c.x = cMinX; c.vx *= -0.85; }
        if (c.x > cMaxX) { c.x = cMaxX; c.vx *= -0.85; }
        if (c.y < cMinY) { c.y = cMinY; c.vy *= -0.85; }
        if (c.y > cMaxY) { c.y = cMaxY; c.vy *= -0.85; }

        // Striker vs Coin collision
        const dx = c.x - striker.x;
        const dy = c.y - striker.y;
        const dist = Math.hypot(dx, dy);
        if (dist < striker.r + c.r && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const kx = striker.vx - c.vx;
          const ky = striker.vy - c.vy;
          const p = 2 * (nx * kx + ny * ky) / 2;
          striker.vx -= p * nx * 0.9;
          striker.vy -= p * ny * 0.9;
          c.vx += p * nx * 0.9;
          c.vy += p * ny * 0.9;
          // separate overlapping
          const overlap = (striker.r + c.r - dist) / 2;
          striker.x -= overlap * nx;
          striker.y -= overlap * ny;
          c.x += overlap * nx;
          c.y += overlap * ny;
          soundEngine.playPop();
        }

        // Coin vs Pocket check
        for (const p of pockets) {
          if (Math.hypot(c.x - p.x, c.y - p.y) < p.r) {
            c.inPocket = true;
            c.vx = 0;
            c.vy = 0;
            soundEngine.playCoin();
            const currTurn = state.turn;
            const pts = c.points;
            setScores((prev) => {
              const updated = currTurn === 1
                ? { ...prev, p1: prev.p1 + pts }
                : { ...prev, p2: prev.p2 + pts };
              state.scores = updated;
              return updated;
            });
            setStatusMsg(`P${currTurn} scored ${c.emoji} +${pts} pts!`);
          }
        }
      });

      // Coin vs Coin collisions
      for (let i = 0; i < coins.length; i++) {
        for (let j = i + 1; j < coins.length; j++) {
          const c1 = coins[i];
          const c2 = coins[j];
          if (c1.inPocket || c2.inPocket) continue;
          const dx = c2.x - c1.x;
          const dy = c2.y - c1.y;
          const dist = Math.hypot(dx, dy);
          if (dist < c1.r + c2.r && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const kx = c1.vx - c2.vx;
            const ky = c1.vy - c2.vy;
            const p = 2 * (nx * kx + ny * ky) / 2;
            c1.vx -= p * nx * 0.85;
            c1.vy -= p * ny * 0.85;
            c2.vx += p * nx * 0.85;
            c2.vy += p * ny * 0.85;
            const overlap = (c1.r + c2.r - dist) / 2;
            c1.x -= overlap * nx;
            c1.y -= overlap * ny;
            c2.x += overlap * nx;
            c2.y += overlap * ny;
          }
        }
      }

      // Check turn end after motion stops
      if (state.isSimulating && !moving) {
        state.isSimulating = false;
        striker.vx = 0;
        striker.vy = 0;

        // Reset striker baseline
        const nextTurn = state.turn === 1 ? 2 : 1;
        state.turn = nextTurn;
        setTurn(nextTurn);
        striker.y = nextTurn === 1 ? 410 : 90;
        striker.x = 250;
        setStrikerX(250);

        // Check victory
        const p1Score = state.scores.p1;
        const p2Score = state.scores.p2;
        const target = levelCfg.coinTarget;
        const activeCoins = coins.filter((c) => !c.inPocket).length;

        if (p1Score >= target || p2Score >= target || activeCoins === 0) {
          setGameOver(true);
          const p1Won = p1Score >= p2Score;
          clearTimeout(aiTimeoutRef.current);
          aiTimeoutRef.current = null;
          if (p1Won) {
            soundEngine.playWin();
            onAddCoins(levelCfg.rewardCoins);
            setStatusMsg(`🎉 Victory! Level ${currentLevel} cleared (+${levelCfg.rewardCoins} coins)`);
            onLevelComplete?.('carrom', currentLevel);
          } else {
            soundEngine.playGameOver();
            setStatusMsg('Game Over! Opponent scored more.');
          }
        } else if (playersMode === 'ai' && nextTurn === 2) {
          // AI turn trigger
          clearTimeout(aiTimeoutRef.current);
          aiTimeoutRef.current = setTimeout(() => {
            aiTimeoutRef.current = null;
            triggerAiShot();
          }, 600);
        }
      }
      } // end if (!paused)

      // --- RENDERING CANVAS ---
      ctx.clearRect(0, 0, 500, 500);

      // Carrom Board Wood Border
      ctx.fillStyle = '#6d4c41';
      ctx.roundRect(0, 0, 500, 500, 16);
      ctx.fill();

      // Board Surface (Light wood with dino jungle accents)
      ctx.fillStyle = '#fcebd9';
      ctx.roundRect(24, 24, 452, 452, 12);
      ctx.fill();

      // Board Inner Decorative Lines
      ctx.strokeStyle = '#d7ccc8';
      ctx.lineWidth = 2;
      ctx.strokeRect(60, 60, 380, 380);

      // Baselines for P1 and P2
      ctx.strokeStyle = '#bcaaa4';
      ctx.lineWidth = 3;
      // P1 baseline
      ctx.beginPath();
      ctx.moveTo(110, 410);
      ctx.lineTo(390, 410);
      ctx.stroke();
      // P2 baseline
      ctx.beginPath();
      ctx.moveTo(110, 90);
      ctx.lineTo(390, 90);
      ctx.stroke();

      // Center circle
      ctx.beginPath();
      ctx.arc(250, 250, 46, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3e0';
      ctx.fill();
      ctx.strokeStyle = '#ffb74d';
      ctx.stroke();

      // Center decorative Dino Footprint
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🐾', 250, 250);

      // Pockets (Corner nets with golden rims)
      pockets.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = '#212121';
        ctx.fill();
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 3;
        ctx.stroke();
      });

      // Render Coins
      coins.forEach((c) => {
        if (c.inPocket) return;
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fillStyle = c.color;
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Coin emoji icon
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.emoji, c.x, c.y);
      });

      // Render Striker
      const activeAvatar = state.turn === 1 ? p1Avatar : p2Avatar;
      ctx.save();
      ctx.beginPath();
      ctx.arc(striker.x, striker.y, striker.r, 0, Math.PI * 2);
      ctx.fillStyle = activeAvatar.color;
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeAvatar.emoji, striker.x, striker.y);

      // Render Aim / Drag Arrow
      if (drag.active && !state.isSimulating) {
        ctx.save();
        const pullDx = drag.currX - drag.startX;
        const pullDy = drag.currY - drag.startY;
        const power = Math.min(Math.hypot(pullDx, pullDy), 120);
        const angle = Math.atan2(pullDy, pullDx);

        // Aim line extends opposite of pull
        const aimDist = power * 2.2;
        const targetX = striker.x - Math.cos(angle) * aimDist;
        const targetY = striker.y - Math.sin(angle) * aimDist;

        ctx.beginPath();
        ctx.setLineDash([6, 4]);
        ctx.moveTo(striker.x, striker.y);
        ctx.lineTo(targetX, targetY);
        ctx.strokeStyle = '#ff1744';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Arrow head
        ctx.beginPath();
        ctx.arc(targetX, targetY, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#ff1744';
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [levelCfg, p1Avatar, p2Avatar, playersMode, currentLevel, paused, onAddCoins, onLevelComplete]);

  // AI Shot Logic
  const triggerAiShot = () => {
    const state = stateRef.current;
    if (state.turn !== 2 || state.isSimulating || gameOver) return;

    // Pick target coin
    const validCoins = state.coins.filter((c) => !c.inPocket);
    if (validCoins.length === 0) return;

    // Find nearest coin to any pocket
    let bestCoin = validCoins[0];
    let minD = 9999;
    validCoins.forEach((c) => {
      state.pockets.forEach((p) => {
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (d < minD) {
          minD = d;
          bestCoin = c;
        }
      });
    });

    // Position striker along baseline to align with target
    const targetX = Math.max(120, Math.min(380, bestCoin.x));
    state.striker.x = targetX;
    state.striker.y = 90;
    setStrikerX(targetX);

    // Aim at target with AI accuracy variation
    const angle = Math.atan2(bestCoin.y - state.striker.y, bestCoin.x - state.striker.x);
    const inaccuracy = (1 - levelCfg.aiAccuracy) * (Math.random() - 0.5) * 0.8;
    const finalAngle = angle + inaccuracy;
    const shotPower = (14 + Math.random() * 6) * levelCfg.aiPower;

    state.striker.vx = Math.cos(finalAngle) * shotPower;
    state.striker.vy = Math.sin(finalAngle) * shotPower;
    state.isSimulating = true;
    soundEngine.playJump();
    setStatusMsg(`🦖 AI Rex shot towards ${bestCoin.emoji}!`);
  };

  // Unified Touch & Mouse Pointer interactions
  const getCanvasPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = 500 / Math.max(1, rect.width);
    const scaleY = 500 / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    if (stateRef.current.isSimulating || gameOver || paused) return;
    if (playersMode === 'ai' && turn === 2) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const { x, y } = getCanvasPoint(e);
    const striker = stateRef.current.striker;

    // If tapping baseline, slide striker horizontally
    const baselineY = turn === 1 ? 410 : 90;
    if (Math.abs(y - baselineY) < 40 && x >= 110 && x <= 390) {
      const clampedX = Math.max(120, Math.min(380, x));
      striker.x = clampedX;
      striker.y = baselineY;
      setStrikerX(Math.round(clampedX));
      soundEngine.playTick();
    }

    stateRef.current.drag = { active: true, startX: x, startY: y, currX: x, currY: y };
  };

  const handlePointerMove = (e) => {
    if (!stateRef.current.drag.active) return;
    const { x, y } = getCanvasPoint(e);
    stateRef.current.drag.currX = x;
    stateRef.current.drag.currY = y;
  };

  const handlePointerUp = () => {
    const state = stateRef.current;
    if (!state.drag.active || state.isSimulating) return;
    state.drag.active = false;

    const pullDx = state.drag.currX - state.drag.startX;
    const pullDy = state.drag.currY - state.drag.startY;
    const dist = Math.hypot(pullDx, pullDy);

    if (dist > 15) {
      const angle = Math.atan2(pullDy, pullDx);
      const power = Math.min(dist * 0.28, 22);

      // Shoot opposite direction of pull
      state.striker.vx = -Math.cos(angle) * power;
      state.striker.vy = -Math.sin(angle) * power;
      state.isSimulating = true;
      soundEngine.playJump();
    }
  };

  const handleBoardKeyDown = (e) => {
    if (gameOver || paused || stateRef.current.isSimulating || (playersMode === 'ai' && turn === 2)) return;
    const striker = stateRef.current.striker;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const clampedX = Math.max(120, Math.min(380, striker.x + (e.key === 'ArrowLeft' ? -12 : 12)));
      striker.x = clampedX;
      striker.y = turn === 1 ? 410 : 90;
      setStrikerX(Math.round(clampedX));
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      striker.vx = 0;
      striker.vy = turn === 1 ? -15 : 15;
      stateRef.current.isSimulating = true;
      soundEngine.playJump();
    }
  };

  const handleNextLevel = () => {
    if (currentLevel < GAME_LEVELS.carrom.maxLevel) {
      setCurrentLevel((l) => l + 1);
    } else {
      resetBoard(currentLevel);
    }
  };

  return (
    <div className="game-stage-layout carrom-fullscreen-view">
      {/* Top Game Bar */}
      <div className="mini-game-top-bar">
        <div className="game-badge-label">
          <span>🦖 Dino Carrom Arena</span>
          <span className="badge-tier">Lv.{currentLevel}</span>
        </div>

        <div className="score-versus-board">
          <div className={`player-pill ${turn === 1 ? 'is-turn' : ''}`}>
            <span>{p1Avatar.emoji} P1</span>
            <b>{scores.p1} pts</b>
          </div>
          <div className="vs-badge">VS</div>
          <div className={`player-pill ${turn === 2 ? 'is-turn' : ''}`}>
            <span>{playersMode === 'ai' ? '🤖 AI' : p2Avatar.emoji + ' P2'}</span>
            <b>{scores.p2} pts</b>
          </div>
        </div>

        <div className="top-action-pills">
          <button
            type="button"
            className="pill-btn tiny"
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button
            type="button"
            className="pill-btn tiny"
            onClick={() => {
              clearTimeout(aiTimeoutRef.current);
              aiTimeoutRef.current = null;
              const nextMode = playersMode === 'pass' ? 'ai' : playersMode === 'ai' ? 'online' : 'pass';
              setPlayersMode(nextMode);
              stateRef.current.turn = 1;
              stateRef.current.striker.x = 250;
              stateRef.current.striker.y = 410;
              setTurn(1);
              if (nextMode === 'online') {
                setOnlineStatus(`Hosting ${roomCode} (Ready for friend)`);
              } else {
                setOnlineStatus('');
              }
            }}
          >
            {playersMode === 'ai' ? '🤖 Vs AI' : playersMode === 'online' ? '🌐 Online' : '👥 Pass & Play'}
          </button>
          <button type="button" className="pill-btn tiny gold" onClick={() => resetBoard(currentLevel)}>
            🔄 Reset
          </button>
          <button type="button" className="pill-btn tiny primary" onClick={onBackToLobby}>
            🏠 Lobby
          </button>
        </div>
      </div>

      {/* Main Board Canvas */}
      <div className="carrom-board-wrapper">
        <canvas
          ref={canvasRef}
          width={500}
          height={500}
          className="carrom-canvas"
          tabIndex={0}
          aria-label="Carrom board. Use the left and right arrow keys to position the striker, then press Space or Enter to shoot."
          onKeyDown={handleBoardKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        {/* Striker Action & Shoot Controls for Mobile */}
        <div className="mobile-action-bar" style={{ display: 'flex', gap: '8px', width: '100%', marginTop: '8px', justifyContent: 'center' }}>
          <button
            type="button"
            className="pill-btn primary"
            style={{ flex: 1, padding: '10px 14px', fontSize: '0.9rem', fontWeight: 900 }}
            disabled={stateRef.current.isSimulating || gameOver || paused || (playersMode === 'ai' && turn === 2)}
            onClick={() => {
              const striker = stateRef.current.striker;
              striker.vx = 0;
              striker.vy = turn === 1 ? -16 : 16;
              stateRef.current.isSimulating = true;
              soundEngine.playJump();
            }}
          >
            ⚡ Strike Center (Shoot)
          </button>
        </div>

        {/* Striker Positioning Bar (Touch slider for ease on mobile) */}
        <div className="striker-slider-control">
          <span>Slide Striker:</span>
          <input
            type="range"
            min="120"
            max="380"
            value={strikerX}
            disabled={stateRef.current.isSimulating || (playersMode === 'ai' && turn === 2)}
            onChange={(e) => {
              if (stateRef.current.isSimulating) return;
              const nextX = Number(e.target.value);
              setStrikerX(nextX);
              stateRef.current.striker.x = nextX;
              stateRef.current.striker.y = turn === 1 ? 410 : 90;
            }}
          />
        </div>

        <div className="carrom-status-strip">{statusMsg}</div>

        {gameOver && (
          <div className="game-overlay-card">
            <h3>{scores.p1 >= scores.p2 ? '🏆 Stage Victory!' : '💔 Game Over!'}</h3>
            <p>P1: {scores.p1} pts — P2: {scores.p2} pts</p>
            <div className="overlay-btns">
              {scores.p1 >= scores.p2 && currentLevel < 10 && (
                <button type="button" className="pill-btn gold" onClick={handleNextLevel}>
                  Next Level ({currentLevel + 1}) ▶
                </button>
              )}
              <button type="button" className="pill-btn primary" onClick={() => resetBoard(currentLevel)}>
                Play Again 🔄
              </button>
              <button type="button" className="pill-btn" onClick={onBackToLobby}>
                Back to Multi Game 🏠
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
