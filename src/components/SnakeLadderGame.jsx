import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GAME_LEVELS } from '../data/levelConfig';
import { soundEngine } from '../audio/soundEngine';

// Animal characters for Snake & Ladder
const ANIMAL_PLAYERS = [
  { id: 'tiger', name: 'Cubby Tiger', emoji: '🐯', color: '#ff9800' },
  { id: 'frog', name: 'Hoppy Frog', emoji: '🐸', color: '#4caf50' },
  { id: 'monkey', name: 'Cheeky Monkey', emoji: '🐵', color: '#8d6e63' },
  { id: 'penguin', name: 'Chilly Penguin', emoji: '🐧', color: '#29b6f6' },
];

// Snakes and Ladders configurations
const LADDERS = {
  4: 14,
  9: 31,
  20: 38,
  28: 84,
  40: 59,
  51: 67,
  63: 81,
  71: 91,
};

const SNAKES = {
  17: 7,
  54: 34,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  99: 78,
};

// Convert tile 1..100 to SVG (0..1000) center coordinates
function getTileCoords(tileNum) {
  const rowFromBottom = Math.floor((tileNum - 1) / 10);
  const colInRow = (tileNum - 1) % 10;
  const col = rowFromBottom % 2 === 1 ? 9 - colInRow : colInRow;
  const rowFromTop = 9 - rowFromBottom;
  return {
    x: col * 100 + 50,
    y: rowFromTop * 100 + 50,
  };
}

export default function SnakeLadderGame({
  level = 1,
  onLevelComplete,
  onAddCoins,
  onBackToLobby,
}) {
  const [currentLevel, setCurrentLevel] = useState(level);
  const [mode, setPlayersMode] = useState('pass'); // 'pass' (player manual) by default
  const [turn, setTurn] = useState(1); // 1 = P1, 2 = P2 or AI
  const [positions, setPositions] = useState({ p1: 1, p2: 1 });
  const [rolling, setRolling] = useState(false);
  const [diceVal, setDiceVal] = useState(1);
  const [gameMsg, setGameMsg] = useState('Roll the lucky dice to begin your safari!');
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [winner, setWinner] = useState(null);
  const [movingStep, setMovingStep] = useState(false);
  const [boostCharges, setBoostCharges] = useState(2);
  const [boostActive, setBoostActive] = useState(false);

  const levelCfg = GAME_LEVELS.snake.getConfig(currentLevel);
  const positionsRef = useRef(positions);
  const operationRef = useRef(0);
  const pausedRef = useRef(paused);
  const modeRef = useRef(mode);
  const boostActiveRef = useRef(boostActive);
  const aiTimeoutRef = useRef(null);
  positionsRef.current = positions;
  pausedRef.current = paused;
  modeRef.current = mode;
  boostActiveRef.current = boostActive;

  // Generate 100 tiles (10x10 boustrophedon zigzag order: 100 to 1)
  const boardTiles = useMemo(() => {
    const tiles = [];
    for (let row = 9; row >= 0; row--) {
      const isEvenRowFromBottom = row % 2 === 1;
      const rowTiles = [];
      for (let col = 0; col < 10; col++) {
        const num = isEvenRowFromBottom
          ? row * 10 + (10 - col)
          : row * 10 + (col + 1);
        rowTiles.push(num);
      }
      tiles.push(...rowTiles);
    }
    return tiles;
  }, []);

  const waitForActiveTime = async (duration, operationId) => {
    let elapsed = 0;
    let previous = performance.now();
    while (elapsed < duration) {
      await new Promise((resolve) => setTimeout(resolve, 30));
      if (operationRef.current !== operationId) return false;
      const now = performance.now();
      if (!pausedRef.current) elapsed += now - previous;
      previous = now;
    }
    return operationRef.current === operationId;
  };

  const movePlayer = async (playerNum, roll, operationId) => {
    if (operationRef.current !== operationId) return;
    setMovingStep(true);
    const key = playerNum === 1 ? 'p1' : 'p2';
    const currentPos = positionsRef.current[key];
    const targetPos = Math.min(100, currentPos + roll);

    setGameMsg(`Player ${playerNum} rolled a 🎲 ${roll}!`);

    for (let step = currentPos + 1; step <= targetPos; step++) {
      if (!(await waitForActiveTime(120, operationId))) return;
      positionsRef.current = { ...positionsRef.current, [key]: step };
      setPositions(positionsRef.current);
      soundEngine.playTick();
    }

    let finalPos = targetPos;
    if (LADDERS[targetPos]) {
      finalPos = LADDERS[targetPos];
      if (!(await waitForActiveTime(300, operationId))) return;
      soundEngine.playJump();
      setGameMsg(`🪜 Wow! Climbed a friendly Giraffe ladder from ${targetPos} to ${finalPos}!`);
      positionsRef.current = { ...positionsRef.current, [key]: finalPos };
      setPositions(positionsRef.current);
    } else if (SNAKES[targetPos]) {
      finalPos = SNAKES[targetPos];
      if (!(await waitForActiveTime(300, operationId))) return;
      soundEngine.playSplat();
      setGameMsg(`🐍 Oops! Slid down a sneaky Python snake from ${targetPos} to ${finalPos}!`);
      positionsRef.current = { ...positionsRef.current, [key]: finalPos };
      setPositions(positionsRef.current);
    }

    if (operationRef.current !== operationId) return;
    if (finalPos >= 100) {
      setGameOver(true);
      setWinner(playerNum);
      if (playerNum === 1) {
        soundEngine.playWin();
        onAddCoins(levelCfg.rewardCoins);
        setGameMsg(`🎉 You reached tile 100! Level ${currentLevel} Complete! (+${levelCfg.rewardCoins} coins)`);
        onLevelComplete?.('snake', currentLevel);
      } else {
        soundEngine.playGameOver();
        setGameMsg('AI Animal won the safari race! Try again!');
      }
      setMovingStep(false);
      return;
    }

    setMovingStep(false);
    const nextTurn = playerNum === 1 ? 2 : 1;
    setTurn(nextTurn);

    if (modeRef.current === 'ai' && nextTurn === 2) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = setTimeout(() => {
        aiTimeoutRef.current = null;
        if (operationRef.current === operationId && modeRef.current === 'ai') {
          rollTurn(2, operationId);
        }
      }, levelCfg.aiSpeedMs);
    }
  };

  const rollTurn = async (playerNum, operationId) => {
    if (operationRef.current !== operationId || gameOver) return;
    setRolling(true);
    soundEngine.playSwap();
    for (let i = 0; i < (playerNum === 2 ? 8 : 9); i++) {
      if (!(await waitForActiveTime(playerNum === 2 ? 50 : 60, operationId))) return;
      setDiceVal(Math.floor(Math.random() * levelCfg.diceMax) + 1);
    }
    if (operationRef.current !== operationId) return;
    const baseRoll = Math.floor(Math.random() * levelCfg.diceMax) + 1;
    const bonus = playerNum === 1 && boostActiveRef.current ? 2 : 0;
    if (bonus > 0) {
      boostActiveRef.current = false;
      setBoostActive(false);
    }
    const finalRoll = baseRoll + bonus;
    setDiceVal(baseRoll);
    setRolling(false);
    await movePlayer(playerNum, finalRoll, operationId);
  };

  const handleRollDice = () => {
    if (rolling || movingStep || gameOver || paused) return;
    rollTurn(turn, operationRef.current);
  };

  const resetGame = () => {
    operationRef.current += 1;
    clearTimeout(aiTimeoutRef.current);
    aiTimeoutRef.current = null;
    positionsRef.current = { p1: 1, p2: 1 };
    setPositions(positionsRef.current);
    setTurn(1);
    setRolling(false);
    setMovingStep(false);
    setDiceVal(1);
    setBoostCharges(2);
    setBoostActive(false);
    setPaused(false);
    setGameOver(false);
    setWinner(null);
    setGameMsg('Roll the lucky dice to begin your safari!');
  };

  useEffect(() => () => {
    operationRef.current += 1;
    clearTimeout(aiTimeoutRef.current);
  }, []);

  const handleNextLevel = () => {
    if (currentLevel < 10) {
      setCurrentLevel((l) => l + 1);
      resetGame();
    }
  };

  return (
    <div className="game-stage-layout snake-fullscreen-view">
      {/* Top Bar */}
      <div className="mini-game-top-bar">
        <div className="game-badge-label">
          <span>🐍 Animal Safari Snakes &amp; Ladders</span>
          <span className="badge-tier">Lv.{currentLevel}</span>
        </div>

        <div className="score-versus-board">
          <div className={`player-pill ${turn === 1 ? 'is-turn' : ''}`}>
            <span>🐯 P1</span>
            <b>Square {positions.p1}/100</b>
          </div>
          <div className="vs-badge">VS</div>
          <div className={`player-pill ${turn === 2 ? 'is-turn' : ''}`}>
            <span>{mode === 'ai' ? '🤖 AI Frog' : '🐸 P2'}</span>
            <b>Square {positions.p2}/100</b>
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
                setPlayersMode((m) => (m === 'ai' ? 'pass' : 'ai'));
                resetGame();
              }}
          >
            {mode === 'ai' ? '🤖 Vs AI' : '👥 Pass & Play'}
          </button>
          <button type="button" className="pill-btn tiny gold" onClick={resetGame}>
            🔄 Restart
          </button>
          <button type="button" className="pill-btn tiny primary" onClick={onBackToLobby}>
            🏠 Lobby
          </button>
        </div>
      </div>

      {/* Main Board 10x10 Grid with SVG Snakes & Ladders Overlay */}
      <div className="snake-board-container">
        <div className="snake-board-stage">
          <div className="snake-grid-100">
          {boardTiles.map((tileNum) => {
            const hasP1 = positions.p1 === tileNum;
            const hasP2 = positions.p2 === tileNum;
            const isLadderStart = LADDERS[tileNum];
            const isSnakeStart = SNAKES[tileNum];

            return (
              <div
                key={tileNum}
                className={`board-cell ${
                  tileNum % 2 === 0 ? 'cell-even' : 'cell-odd'
                } ${tileNum === 100 ? 'cell-goal' : ''}`}
              >
                <span className="cell-num">{tileNum}</span>

                {/* Snake or Ladder Indicator */}
                {isLadderStart && (
                  <span className="board-badge ladder-badge" title={`Ladder to ${isLadderStart}`}>
                    🪜⤴{isLadderStart}
                  </span>
                )}
                {isSnakeStart && (
                  <span className="board-badge snake-badge" title={`Snake to ${isSnakeStart}`}>
                    🐍⤵{isSnakeStart}
                  </span>
                )}
                {tileNum === 100 && <span className="goal-crown">👑 WIN!</span>}

                {/* Animated Tokens */}
                <div className="cell-tokens">
                  {hasP1 && <span className="token token-p1" title="P1 Tiger">🐯</span>}
                  {hasP2 && <span className="token token-p2" title="P2 Frog">🐸</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* SVG Visual Snakes & Ladders Overlay */}
        <svg
          viewBox="0 0 1000 1000"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 4,
          }}
        >
          {Object.entries(LADDERS).map(([from, to]) => {
            const a = getTileCoords(Number(from));
            const b = getTileCoords(Number(to));
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 14;
            const ny = (dx / len) * 14;
            const steps = Math.max(4, Math.floor(len / 55));
            return (
              <g key={`lad-${from}`} opacity="0.82">
                <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#8d6e63" strokeWidth="8" strokeLinecap="round" />
                <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#8d6e63" strokeWidth="8" strokeLinecap="round" />
                {Array.from({ length: steps - 1 }, (_, idx) => {
                  const t = (idx + 1) / steps;
                  const rx = a.x + dx * t;
                  const ry = a.y + dy * t;
                  return (
                    <line
                      key={idx}
                      x1={rx + nx}
                      y1={ry + ny}
                      x2={rx - nx}
                      y2={ry - ny}
                      stroke="#ffb74d"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>
            );
          })}
          {Object.entries(SNAKES).map(([from, to]) => {
            const a = getTileCoords(Number(from));
            const b = getTileCoords(Number(to));
            const mx = (a.x + b.x) / 2 + (a.y - b.y) * 0.22;
            const my = (a.y + b.y) / 2 + (b.x - a.x) * 0.22;
            return (
              <g key={`snk-${from}`} opacity="0.82">
                <path
                  d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                  fill="none"
                  stroke="#e53935"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray="18 8"
                />
                <circle cx={a.x} cy={a.y} r="14" fill="#c62828" />
                <circle cx={a.x - 4} cy={a.y - 3} r="3" fill="#fff" />
                <circle cx={a.x + 4} cy={a.y - 3} r="3" fill="#fff" />
              </g>
            );
          })}
        </svg>
        </div>

        {/* Dice & Controls Row */}
        <div className="snake-control-dock">
          <div className="dice-display-box" onClick={handleRollDice}>
            <div className={`dice-cube ${rolling ? 'is-rolling' : ''}`}>
              {['⚀', '⚁', '⚂', '⚃', '⚄', '⚅', '7️⃣', '8️⃣'][diceVal - 1] || '🎲'}
            </div>
            <span className="dice-val-label">{diceVal}</span>
          </div>

          <div className="dice-action-col">
            <button
              type="button"
              className="pill-btn gold big-roll-btn"
              disabled={rolling || movingStep || paused || (mode === 'ai' && turn === 2) || gameOver}
              onClick={handleRollDice}
            >
              {rolling ? 'Rolling... 🎲' : turn === 1 ? '🐯 P1: Roll Dice!' : '🐸 P2: Roll Dice!'}
            </button>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className={`pill-btn tiny ${boostActive ? 'primary' : 'gold'}`}
                disabled={boostCharges <= 0 || boostActive || rolling || movingStep || gameOver}
                onClick={() => {
                  setBoostCharges((c) => Math.max(0, c - 1));
                  setBoostActive(true);
                  soundEngine.playSpecial('rainbow');
                }}
              >
                ⚡ Boost +2 ({boostCharges})
              </button>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#37474f' }}>
                📐 P1 Rem: {100 - positions.p1} | P2 Rem: {100 - positions.p2}
              </span>
            </div>
            <div className="safari-status-text">{gameMsg}</div>
          </div>
        </div>

        {/* Victory Card */}
        {gameOver && (
          <div className="game-overlay-card">
            <h3>{winner === 1 ? '🎉 Safari Champion!' : '🥈 Runner Up!'}</h3>
            <p>{winner === 1 ? 'Player 1 reached square 100!' : 'Player 2 reached square 100!'}</p>
            <div className="overlay-btns">
              {winner === 1 && currentLevel < 10 && (
                <button type="button" className="pill-btn gold" onClick={handleNextLevel}>
                  Next Safari Lv.{currentLevel + 1} ▶
                </button>
              )}
              <button type="button" className="pill-btn primary" onClick={resetGame}>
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
