import React, { useState, useMemo } from 'react';
import { RIDERS, SCOOTERS } from '../data/gameData';

const GAME_META = {
  hybrid: { id: 'hybrid', title: 'Scooty + Block Blast Mix', emoji: '⚡', category: 'Action', keywords: 'hybrid mix scooty scooter block blast duo combo' },
  scooter: { id: 'scooter', title: 'Scooter Hop! 3D Runner', emoji: '🛴', category: 'Action', keywords: 'scooter scooty hop 3d runner action arcade fullscreen' },
  puzzle: { id: 'puzzle', title: 'Block Pop! Kawaii Match', emoji: '🧩', category: 'Puzzle', keywords: 'block pop match 3 puzzle kawaii' },
  carrom: { id: 'carrom', title: 'Dino Carrom Board', emoji: '🦖', category: 'Board', keywords: 'carrom dino board physics ai' },
  snake: { id: 'snake', title: 'Animal Snakes & Ladders', emoji: '🐍', category: 'Board', keywords: 'snake ladder safari board dice animal' },
};

const CATEGORIES = ['All', 'Action', 'Board', 'Puzzle'];

export default function MultiGameLobby({
  onSelectGame,
  save,
  onOpenGarage,
  onOpenStages,
}) {
  const currentRider = RIDERS.find((r) => r.id === save.selectedRiderId) || RIDERS[0];
  const currentScooter = SCOOTERS.find((sc) => sc.id === save.selectedScooterId) || SCOOTERS[0];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const levels = save.gameLevels || {
    carrom: 1,
    snake: 1,
    scooter: 1,
    puzzle: 1,
  };

  const recentlyPlayed = useMemo(() => {
    if (!Array.isArray(save.recentlyPlayed)) return [];
    return save.recentlyPlayed.map((id) => GAME_META[id]).filter(Boolean);
  }, [save.recentlyPlayed]);

  const isGameVisible = (id) => {
    const meta = GAME_META[id];
    if (!meta) return true;
    const catOk = selectedCategory === 'All' || meta.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const searchOk = !q || meta.title.toLowerCase().includes(q) || meta.keywords.includes(q);
    return catOk && searchOk;
  };

  return (
    <div className="lobby-container">
      {/* Hero Header */}
      <div className="lobby-hero">
        <div className="lobby-badge">🎮 ARCADE MULTI-GAME HUB</div>
        <h1 className="lobby-title">
          <span className="title-gradient">Toybox Multi Game</span>
        </h1>
        <p className="lobby-desc">
          Choose your favorite game to launch in full-screen arcade view!
          Earn Toybox Coins, level up across action, board &amp; puzzle arenas, and collect kawaii animal riders &amp; blocky scooters.
        </p>

        <div className="lobby-wallet-bar">
          <div className="wallet-chip">
            <span className="wallet-icon">🪙</span>
            <div>
              <div className="wallet-label">TOYBOX COINS</div>
              <div className="wallet-val">{save.coins}</div>
            </div>
          </div>
          <div className="wallet-chip">
            <span className="wallet-icon">🏆</span>
            <div>
              <div className="wallet-label">BEST SCORE</div>
              <div className="wallet-val">{save.bestScore.toLocaleString()}</div>
            </div>
          </div>
          <div className="wallet-chip">
            <span className="wallet-icon">🛴</span>
            <div>
              <div className="wallet-label">ENDLESS RECORD</div>
              <div className="wallet-val">{save.bestEndlessDist}m</div>
            </div>
          </div>
          <div className="wallet-chip">
            <span className="wallet-icon">🐾</span>
            <div>
              <div className="wallet-label">EQUIPPED</div>
              <div className="wallet-val">
                {currentRider.emoji} + {currentScooter.emoji}
              </div>
            </div>
          </div>
        </div>

        <div className="lobby-top-actions">
          <button type="button" className="pill-btn primary" onClick={onOpenGarage}>
            🎨 Animal &amp; Scooter Garage
          </button>
          <button type="button" className="pill-btn gold" onClick={onOpenStages}>
            🗺️ World Stages &amp; Records
          </button>
        </div>
      </div>

      {/* Search, Category Filters & Recently Played */}
      <div className="lobby-filter-bar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search games (e.g. Scooty, Block Blast, Carrom, Snake)..."
            aria-label="Search games"
            className="lobby-search-input"
          />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn tiny ${selectedCategory === cat ? 'primary' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        {recentlyPlayed.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#455a64' }}>🕒 Recently Played:</span>
            {recentlyPlayed.map((g) => (
              <button
                key={g.id}
                type="button"
                className="pill-btn tiny gold"
                onClick={() => onSelectGame(g.id)}
              >
                {g.emoji} {g.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Game Selection Cards Grid */}
      <div className="games-grid">
        {/* Game 1: Scooty + Block Blast Mix */}
        {isGameVisible('hybrid') && (
        <div className="game-card hybrid-theme" onClick={() => onSelectGame('hybrid')}>
          <div className="game-card-banner">
            <span className="mode-pill duo-pill">⚡ SCOOTY × BLOCK BLAST</span>
            <span className="hot-tag">🔥 MIX MODE</span>
          </div>
          <div className="game-card-visual">
            <div className="hybrid-split-preview">
              <span>{currentRider.emoji}🛴</span>
              <span className="split-divider">⚡</span>
              <span>🧱💥</span>
            </div>
          </div>
          <div className="game-card-content">
            <div className="game-title-row">
              <h2 className="game-name">⚡ Scooty + Block Blast Mix</h2>
              <span className="game-badge-hybrid">Live Mix Overlay</span>
            </div>
            <p className="game-blurb">
              Full-screen 3D isometric Scooty riding from bottom to top with an interactive 8×8 Block Blast board right at the bottom! Place brick shapes to clear rows &amp; columns and trigger live boosts.
            </p>
            <ul className="game-features">
              <li>🧱 Drag &amp; drop polyomino shapes to blast full rows/cols</li>
              <li>⚡ Line blasts trigger Nitro, Bubble Shield, Jump &amp; Fever!</li>
              <li>🛴 Full-screen isometric Scooty behind glassmorphic board</li>
            </ul>
            <button
              type="button"
              className="launch-btn hybrid-launch"
              onClick={(e) => {
                e.stopPropagation();
                onSelectGame('hybrid');
              }}
            >
              <span>Play Scooty × Block Blast</span>
              <span className="launch-arrow">▶</span>
            </button>
          </div>
        </div>
        )}

        {/* Game 2: Scooter Hop 3D */}
        {isGameVisible('scooter') && (
        <div className="game-card scooter-theme" onClick={() => onSelectGame('scooter')}>
          <div className="game-card-banner">
            <span className="mode-pill">💨 ACTION ARCADE</span>
            <span className="hot-tag">🔥 FULLSCREEN</span>
          </div>
          <div className="game-card-visual">
            <div className="floating-preview-art scooter-art">
              <span className="art-rider">{currentRider.emoji}</span>
              <span className="art-scooter">🛴💨</span>
              <div className="art-track-lines">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
          <div className="game-card-content">
            <div className="game-title-row">
              <h2 className="game-name">🛴 Scooter Hop! 3D Runner</h2>
              <span className="game-badge-speed">Speed &amp; Tricks</span>
            </div>
            <p className="game-blurb">
              Ride your blocky scooter in full-screen bottom-to-top 3D isometric worlds! Dodge crates, hop puddles, collect coins &amp; mystery fruit cubes, and activate nitro surges.
            </p>
            <ul className="game-features">
              <li>✨ Edge-to-edge 2.5D Isometric Toy Worlds &amp; Obstacles</li>
              <li>⚡ Nitro Surges, Bubble Shields &amp; Magnet Traps</li>
              <li>🎮 Keyboard, Swipe &amp; On-screen Hop Controls</li>
            </ul>
            <button
              type="button"
              className="launch-btn scooter-launch"
              onClick={(e) => {
                e.stopPropagation();
                onSelectGame('scooter');
              }}
            >
              <span>Play Scooter Hop</span>
              <span className="launch-arrow">▶</span>
            </button>
          </div>
        </div>
        )}

        {/* Game 3: Block Pop Match-3 */}
        {isGameVisible('puzzle') && (
        <div className="game-card puzzle-theme" onClick={() => onSelectGame('puzzle')}>
          <div className="game-card-banner">
            <span className="mode-pill">🧩 MATCH-3 PUZZLE</span>
            <span className="hot-tag">⭐ FULLSCREEN</span>
          </div>
          <div className="game-card-visual">
            <div className="floating-preview-art puzzle-art">
              <span className="art-tile tile-1">🍓</span>
              <span className="art-tile tile-2">🥦</span>
              <span className="art-tile tile-3">🚀</span>
              <span className="art-tile tile-4">🐼</span>
              <span className="art-tile tile-5">🦆</span>
            </div>
          </div>
          <div className="game-card-content">
            <div className="game-title-row">
              <h2 className="game-name">🧩 Block Pop! Kawaii Match</h2>
              <span className="game-badge-puzzle">Casual &amp; Combos</span>
            </div>
            <p className="game-blurb">
              A 7×7 juicy match-3 board featuring Fruits, Veggies, Toys &amp; Animals!
              Trigger 4-in-a-row Rockets, L/T Shape Bombs, and 5-in-a-row Rainbow Pinata cascades.
            </p>
            <ul className="game-features">
              <li>🍓 Strawberry, Broccoli, Panda &amp; Toy Bricks</li>
              <li>💥 Chain Reaction Combos &amp; Special Blasts</li>
              <li>🌈 Rainbow Fever Bar &amp; High Score Streaks</li>
            </ul>
            <button
              type="button"
              className="launch-btn puzzle-launch"
              onClick={(e) => {
                e.stopPropagation();
                onSelectGame('puzzle');
              }}
            >
              <span>Play Block Pop</span>
              <span className="launch-arrow">▶</span>
            </button>
          </div>
        </div>
        )}

        {/* Game 4: Dino & Animal Carrom */}
        {isGameVisible('carrom') && (
        <div className="game-card carrom-theme" onClick={() => onSelectGame('carrom')}>
          <div className="game-card-banner">
            <span className="mode-pill carrom-pill">🦖 DINO CARROM</span>
            <span className="hot-tag">⭐ Lv.{levels.carrom || 1}</span>
          </div>
          <div className="game-card-visual">
            <div className="floating-preview-art carrom-art">
              <span className="art-striker">🦖</span>
              <span className="art-coin c1">🥚</span>
              <span className="art-coin c2">🍖</span>
              <span className="art-coin c3">🌿</span>
            </div>
          </div>
          <div className="game-card-content">
            <div className="game-title-row">
              <h2 className="game-name">🦖 Dino Carrom Board</h2>
              <span className="game-badge-speed">Physics &amp; AI</span>
            </div>
            <p className="game-blurb">
              Flick the T-Rex striker, bank shots against smooth wooden rails, pocket Golden Dino Eggs and Herbivore coins! Supports single player vs AI and pass-and-play.
            </p>
            <ul className="game-features">
              <li>🎯 Realistic 60FPS physics &amp; striker sliding</li>
              <li>🤖 Smart AI opponent with 10 difficulty tiers</li>
              <li>👥 2-Player Pass &amp; Play on the same screen</li>
            </ul>
            <button
              type="button"
              className="launch-btn carrom-launch"
              onClick={(e) => {
                e.stopPropagation();
                onSelectGame('carrom');
              }}
            >
              <span>Play Dino Carrom</span>
              <span className="launch-arrow">▶</span>
            </button>
          </div>
        </div>
        )}

        {/* Game 5: Animal Safari Snakes & Ladders */}
        {isGameVisible('snake') && (
        <div className="game-card snake-theme" onClick={() => onSelectGame('snake')}>
          <div className="game-card-banner">
            <span className="mode-pill snake-pill">🐍 SAFARI BOARD</span>
            <span className="hot-tag">⭐ Lv.{levels.snake || 1}</span>
          </div>
          <div className="game-card-visual">
            <div className="floating-preview-art snake-art">
              <span className="art-animal a1">🐯</span>
              <span className="art-ladder">🪜</span>
              <span className="art-snake">🐍</span>
              <span className="art-animal a2">🐸</span>
            </div>
          </div>
          <div className="game-card-content">
            <div className="game-title-row">
              <h2 className="game-name">🐍 Animal Snakes &amp; Ladders</h2>
              <span className="game-badge-puzzle">Animated Motion</span>
            </div>
            <p className="game-blurb">
              Classic 100-tile safari board with smooth step-by-step token motion! Climb Giraffe ladders, avoid Python slides, and race against the Frog AI to tile 100.
            </p>
            <ul className="game-features">
              <li>🎲 Rolling 3D dice &amp; step-by-step token walk</li>
              <li>🪜 Animated ladder climbs &amp; snake slithers</li>
              <li>👑 Progressive 10-level safari difficulty</li>
            </ul>
            <button
              type="button"
              className="launch-btn snake-launch"
              onClick={(e) => {
                e.stopPropagation();
                onSelectGame('snake');
              }}
            >
              <span>Play Safari Race</span>
              <span className="launch-arrow">▶</span>
            </button>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
