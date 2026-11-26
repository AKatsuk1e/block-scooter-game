import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RIDERS, SCOOTERS, STAGES, ZONES } from './data/gameData';
import { soundEngine } from './audio/soundEngine';
import IsometricScooterCanvas from './components/IsometricScooterCanvas';
import BlockPuzzleBoard from './components/BlockPuzzleBoard';
import BlockBlastBoard from './components/BlockBlastBoard';
import GameHUD from './components/GameHUD';
import GarageModal from './components/GarageModal';
import StageSelectModal from './components/StageSelectModal';
import MultiGameLobby from './components/MultiGameLobby';
import CarromGame from './components/CarromGame';
import SnakeLadderGame from './components/SnakeLadderGame';

const STORAGE_KEY = 'scooter_block_pop_save_v1';
const MAX_HEARTS = 3;

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.gameLevels) {
        parsed.gameLevels = { carrom: 1, snake: 1, scooter: 1, puzzle: 1 };
      }
      if (Array.isArray(parsed.recentlyPlayed)) {
        parsed.recentlyPlayed = parsed.recentlyPlayed.filter((g) => g !== 'cricket');
      }
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {
    coins: 100,
    unlockedRiders: ['panda'],
    unlockedScooters: ['berry'],
    selectedRiderId: 'panda',
    selectedScooterId: 'berry',
    completedStages: [],
    bestEndlessDist: 0,
    bestScore: 0,
    gameLevels: {
      carrom: 1,
      snake: 1,
      scooter: 1,
      puzzle: 1,
    },
  };
}

const VALID_GAMES = ['lobby', 'scooter', 'puzzle', 'hybrid', 'carrom', 'snake'];

function getInitialGameFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_GAMES.includes(hash) ? hash : 'lobby';
}

export default function App() {
  const [save, setSave] = useState(loadSave);
  const [activeGame, setActiveGame] = useState(getInitialGameFromHash);
  const [stageId, setStageId] = useState('stage-1');
  const [resetSignal, setResetSignal] = useState(1);

  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [feverPct, setFeverPct] = useState(0);
  const [stageProgress, setStageProgress] = useState({
    fruit: 0,
    veggie: 0,
    toy: 0,
    animal: 0,
    sunny: 0,
    trackCoins: 0,
  });

  const [powerQueue, setPowerQueue] = useState([]);
  const [activePowers, setActivePowers] = useState({
    nitro: false,
    shield: false,
    magnet: false,
    buddy: false,
    fever: false,
  });

  const [smartSteer, setSmartSteer] = useState(false);
  const [muted, setMuted] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [modal, setModal] = useState(null); // 'garage' | 'stages' | null
  const [runOutcome, setRunOutcome] = useState(null); // null | 'win' | 'gameover'
  const [stageToast, setStageToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage errors
    }
  }, [save]);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const currentStage = useMemo(
    () => STAGES.find((s) => s.id === stageId) || STAGES[0],
    [stageId]
  );

  const currentZone = useMemo(() => {
    const seq = currentStage.zoneSequence;
    const step = currentStage.id === 'endless' ? 250 : 220;
    const idx = Math.floor(distance / step) % seq.length;
    const zoneKey = seq[idx];
    return ZONES.find((z) => z.id === zoneKey) || ZONES[0];
  }, [currentStage, distance]);

  const rider = useMemo(
    () => RIDERS.find((r) => r.id === save.selectedRiderId) || RIDERS[0],
    [save.selectedRiderId]
  );

  const scooter = useMemo(
    () => SCOOTERS.find((sc) => sc.id === save.selectedScooterId) || SCOOTERS[0],
    [save.selectedScooterId]
  );

  const isPaused = manualPaused || modal !== null || runOutcome !== null;

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimerRef.current);
    setStageToast(msg);
    toastTimerRef.current = setTimeout(() => setStageToast(null), 3200);
  }, []);

  const startFreshRun = useCallback(
    (nextStageId = stageId, targetGame = null) => {
      setStageId(nextStageId);
      if (targetGame) {
        setActiveGame(targetGame);
      }
      setScore(0);
      setDistance(0);
      setHearts(MAX_HEARTS);
      setFeverPct(0);
      setStageProgress({
        fruit: 0,
        veggie: 0,
        toy: 0,
        animal: 0,
        sunny: 0,
        trackCoins: 0,
      });
      setPowerQueue([]);
      setActivePowers({
        nitro: false,
        shield: false,
        magnet: false,
        buddy: false,
        fever: false,
      });
      setManualPaused(false);
      setRunOutcome(null);
      setResetSignal((n) => n + 1);
    },
    [stageId]
  );

  useEffect(() => {
    const targetHash = activeGame === 'lobby' ? '#lobby' : `#${activeGame}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [activeGame]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialGameFromHash();
      if (next === 'scooter' || next === 'puzzle' || next === 'hybrid') {
        startFreshRun(stageId, next);
      } else {
        setActiveGame(next);
        setManualPaused(false);
        setRunOutcome(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [stageId, startFreshRun]);

  const handleSelectGame = (mode) => {
    soundEngine.playSwap();
    // Default smart steer to true in hybrid so player can focus on placing blocks
    setSmartSteer(mode === 'hybrid');
    setActiveGame(mode);
    if (mode !== 'lobby') {
      setSave((sv) => {
        const prev = Array.isArray(sv.recentlyPlayed) ? sv.recentlyPlayed : [];
        const updated = [mode, ...prev.filter((g) => g !== mode && g !== 'cricket')].slice(0, 4);
        return { ...sv, recentlyPlayed: updated };
      });
    }
    if (mode === 'scooter' || mode === 'puzzle' || mode === 'hybrid') {
      startFreshRun(stageId, mode);
    }
  };

  const handleBackToLobby = () => {
    soundEngine.playSwap();
    setActiveGame('lobby');
    setManualPaused(false);
    setRunOutcome(null);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleAddCoins = useCallback((amount) => {
    setSave((sv) => ({ ...sv, coins: (sv.coins || 0) + amount }));
  }, []);

  const handleLevelComplete = useCallback((gameKey, finishedLevel) => {
    setSave((sv) => {
      const currentLevels = sv.gameLevels || { carrom: 1, snake: 1, scooter: 1, puzzle: 1 };
      const current = currentLevels[gameKey] || 1;
      const nextLevel = Math.min(10, Math.max(current, finishedLevel + 1));
      return {
        ...sv,
        gameLevels: {
          ...currentLevels,
          [gameKey]: nextLevel,
        },
      };
    });
  }, []);

  // Match-3 & Block Blast effects -> Power up Scooter & Gain Points
  const handleMatchEffects = useCallback(
    ({ countsByType = {}, combo = 1, triggeredSpecial = null, totalCleared = 0, placedCount = 0 }) => {
      const queued = [];

      if (countsByType.fruit > 0) queued.push({ kind: 'nitro' });
      if (countsByType.veggie > 0) {
        queued.push({ kind: 'shield' });
        if (countsByType.veggie >= 4) {
          setHearts((h) => Math.min(MAX_HEARTS, h + 1));
        }
      }
      if (countsByType.toy > 0) queued.push({ kind: 'jump' });
      if (countsByType.animal > 0) queued.push({ kind: 'buddy' });
      if (countsByType.sunny > 0) queued.push({ kind: 'coinRain' });

      if (triggeredSpecial === 'bomb' || triggeredSpecial === 'row' || triggeredSpecial === 'col') {
        queued.push({ kind: 'blastAhead' });
      }
      if (triggeredSpecial === 'rainbow') {
        queued.push({ kind: 'fever' });
      }

      const buddyMult = activePowers.buddy ? 2 : 1;
      const gainedScore = (totalCleared * 35 + placedCount * 10) * combo * buddyMult;
      const gainedCoins =
        totalCleared > 0
          ? Math.max(1, Math.floor(totalCleared / 2) + (combo > 1 ? combo : 0))
          : placedCount >= 4
            ? 1
            : 0;

      if (gainedScore > 0) {
        setScore((prev) => {
          const nextScore = prev + gainedScore;
          setSave((sv) => (nextScore > sv.bestScore ? { ...sv, bestScore: nextScore } : sv));
          return nextScore;
        });
      }

      if (gainedCoins > 0) {
        setSave((sv) => ({ ...sv, coins: sv.coins + gainedCoins }));
      }

      setStageProgress((sp) => ({
        ...sp,
        fruit: sp.fruit + (countsByType.fruit || 0),
        veggie: sp.veggie + (countsByType.veggie || 0),
        toy: sp.toy + (countsByType.toy || 0),
        animal: sp.animal + (countsByType.animal || 0),
        sunny: sp.sunny + (countsByType.sunny || 0),
      }));

      const feverGain =
        (totalCleared * 4.5 + placedCount * 1.6 + (countsByType.sunny || 0) * 5 + (combo - 1) * 8) *
        rider.bonusFever;

      setFeverPct((prev) => {
        const next = prev + feverGain;
        if (next >= 100) {
          queued.push({ kind: 'fever' });
          soundEngine.playSpecial('rainbow');
          return 0;
        }
        return next;
      });

      if (queued.length > 0) {
        setPowerQueue((old) => [...old, ...queued]);
      }
    },
    [activePowers.buddy, rider.bonusFever]
  );

  const handleConsumePowerQueue = useCallback(() => {
    setPowerQueue([]);
  }, []);

  const handleProgressTick = useCallback(
    ({ totalDistance, powers }) => {
      setDistance(totalDistance);
      setActivePowers(powers);

      setSave((sv) => {
        let changed = false;
        const next = { ...sv };
        if (currentStage.id === 'endless' && totalDistance > sv.bestEndlessDist) {
          next.bestEndlessDist = totalDistance;
          changed = true;
        }
        return changed ? next : sv;
      });
    },
    [currentStage.id]
  );

  const handleCollectCoin = useCallback((amount) => {
    setSave((sv) => ({ ...sv, coins: sv.coins + amount }));
    setScore((sc) => sc + amount * 25);
    setStageProgress((sp) => ({ ...sp, trackCoins: sp.trackCoins + amount }));
  }, []);

  const handleBreakCrate = useCallback(() => {
    setSave((sv) => ({ ...sv, coins: sv.coins + 3 }));
    setScore((sc) => sc + 80);
  }, []);

  const handleCollectMystery = useCallback((theme) => {
    setSave((sv) => ({ ...sv, coins: sv.coins + 5 }));
    setScore((sc) => sc + 150);
    setStageProgress((sp) => ({
      ...sp,
      [theme]: (sp[theme] || 0) + 1,
    }));

    const queued = [];
    if (theme === 'fruit') {
      queued.push({ kind: 'nitro' });
      showToast('🍓 Nitro Boost Activated!');
    } else if (theme === 'veggie') {
      queued.push({ kind: 'shield' });
      setHearts((h) => Math.min(MAX_HEARTS, h + 1));
      showToast('🥦 Bubble Shield & +1 Heart!');
    } else if (theme === 'toy') {
      queued.push({ kind: 'jump' });
      showToast('🚀 Trick Jump & Magnet Power!');
    } else if (theme === 'animal') {
      queued.push({ kind: 'buddy' });
      showToast('🐼 Animal Buddies x2 Score!');
    } else if (theme === 'sunny') {
      queued.push({ kind: 'coinRain' });
      showToast('🦆 Coin Rain Shower!');
    }
    if (queued.length > 0) {
      setPowerQueue((old) => [...old, ...queued]);
    }
  }, [showToast]);

  const handleHitObstacle = useCallback(() => {
    setHearts((h) => {
      const next = Math.max(0, h - 1);
      if (next === 0) {
        setRunOutcome('gameover');
      }
      return next;
    });
  }, []);

  const handleBoardJammed = useCallback(() => {
    if (activePowers.shield || activePowers.fever) {
      soundEngine.playShield();
      showToast('🛡️ Shield absorbed the Block Jam! Fresh board ready!');
      return;
    }
    soundEngine.playBump();
    showToast('💥 Board Jammed! -1 ❤️ & Fresh Board!');
    handleHitObstacle();
  }, [activePowers.fever, activePowers.shield, handleHitObstacle, showToast]);

  const currentStageIndex = STAGES.findIndex((s) => s.id === stageId);
  const nextStage =
    currentStageIndex >= 0 && currentStageIndex + 1 < STAGES.length
      ? STAGES[currentStageIndex + 1]
      : null;

  // Check Adventure Stage completion
  useEffect(() => {
    if (runOutcome !== null || !currentStage.targetDistance || activeGame === 'lobby') return;
    if (activeGame === 'carrom' || activeGame === 'snake') return;

    const distOk = distance >= currentStage.targetDistance;
    let subOk = true;
    if (activeGame === 'scooter') {
      // Standalone scooter runner mode completes smoothly when reaching target distance
      subOk = distOk;
    } else if (currentStage.goalType === 'fruit') subOk = stageProgress.fruit >= currentStage.goalCount;
    else if (currentStage.goalType === 'veggie') subOk = stageProgress.veggie >= currentStage.goalCount;
    else if (currentStage.goalType === 'toy') subOk = stageProgress.toy >= currentStage.goalCount;
    else if (currentStage.goalType === 'animal') subOk = stageProgress.animal >= currentStage.goalCount;
    else if (currentStage.goalType === 'coins') subOk = stageProgress.trackCoins >= currentStage.goalCount;

    if (activeGame === 'puzzle') {
      const targetPops = currentStage.goalCount || 20;
      const totalPops =
        stageProgress.fruit + stageProgress.veggie + stageProgress.toy + stageProgress.animal;
      if (totalPops >= targetPops) {
        soundEngine.playWin();
        setRunOutcome('win');
        setSave((sv) => {
          const already = sv.completedStages.includes(currentStage.id);
          return {
            ...sv,
            coins: sv.coins + currentStage.rewardCoins,
            completedStages: already ? sv.completedStages : [...sv.completedStages, currentStage.id],
            bestScore: Math.max(sv.bestScore, score),
          };
        });
      }
      return;
    }

    if (distOk && subOk) {
      soundEngine.playWin();
      setSave((sv) => {
        const already = sv.completedStages.includes(currentStage.id);
        return {
          ...sv,
          coins: sv.coins + currentStage.rewardCoins,
          completedStages: already ? sv.completedStages : [...sv.completedStages, currentStage.id],
          bestScore: Math.max(sv.bestScore, score),
        };
      });
      if ((activeGame === 'scooter' || activeGame === 'hybrid') && nextStage) {
        showToast(`🎉 ${currentStage.title} Cleared! +${currentStage.rewardCoins} 🪙 · Advancing to ${nextStage.title}!`);
        setStageId(nextStage.id);
      } else {
        setRunOutcome('win');
      }
    }
  }, [distance, stageProgress, currentStage, runOutcome, score, activeGame, nextStage, showToast]);

  const isInGame = activeGame !== 'lobby';

  return (
    <div className={`app-shell mode-${activeGame}`}>
      {/* Top Header Navigation — visible in lobby */}
      {!isInGame && (
        <header className="topbar">
          <div className="brand-group" onClick={handleBackToLobby} style={{ cursor: 'pointer' }}>
            <div className="brand-logo" aria-hidden="true">🎮</div>
            <div>
              <div className="brand-title">Toybox Multi Game Arcade</div>
              <div className="brand-sub">Scooty × Block Blast, Runner, Puzzle &amp; Classic Boards</div>
            </div>
          </div>

          <div className="topbar-actions">
            <button type="button" className="pill-btn gold" onClick={() => setModal('stages')}>
              🗺️ Stages
            </button>
            <button type="button" className="pill-btn primary" onClick={() => setModal('garage')}>
              🎨 Garage
            </button>
            <button type="button" className="pill-btn" onClick={toggleMute}>
              {muted ? '🔇 Muted' : '🔊 Sound'}
            </button>
          </div>
        </header>
      )}

      {stageToast && <div className="stage-toast">{stageToast}</div>}

      {/* Main View Area */}
      {activeGame === 'lobby' ? (
        <MultiGameLobby
          save={save}
          onSelectGame={handleSelectGame}
          onOpenGarage={() => setModal('garage')}
          onOpenStages={() => setModal('stages')}
        />
      ) : activeGame === 'carrom' ? (
        <CarromGame
          level={save.gameLevels?.carrom || 1}
          onLevelComplete={handleLevelComplete}
          onAddCoins={handleAddCoins}
          onBackToLobby={handleBackToLobby}
        />
      ) : activeGame === 'snake' ? (
        <SnakeLadderGame
          level={save.gameLevels?.snake || 1}
          onLevelComplete={handleLevelComplete}
          onAddCoins={handleAddCoins}
          onBackToLobby={handleBackToLobby}
        />
      ) : (
        <>
          <GameHUD
            score={score}
            distance={distance}
            hearts={hearts}
            maxHearts={MAX_HEARTS}
            feverPct={feverPct}
            coins={save.coins}
            stage={currentStage}
            stageProgress={stageProgress}
            isPaused={manualPaused}
            muted={muted}
            activeGame={activeGame}
            smartSteer={smartSteer}
            onToggleSmartSteer={() => setSmartSteer((s) => !s)}
            onTogglePause={() => setManualPaused((p) => !p)}
            onRestart={() => startFreshRun(stageId)}
            onOpenStages={() => setModal('stages')}
            onOpenGarage={() => setModal('garage')}
            onToggleMute={toggleMute}
            onBackToLobby={handleBackToLobby}
          />

          <main className={`game-stage-layout layout-${activeGame}`}>
            {(activeGame === 'scooter' || activeGame === 'hybrid') && (
              <div className="stage-component-wrap is-fullscreen">
                <IsometricScooterCanvas
                  zone={currentZone}
                  rider={rider}
                  scooter={scooter}
                  smartSteer={smartSteer}
                  paused={isPaused}
                  powerQueue={powerQueue}
                  onConsumePowerQueue={handleConsumePowerQueue}
                  resetSignal={resetSignal}
                  obstacleRate={currentStage.obstacleRate}
                  onProgressTick={handleProgressTick}
                  onCollectCoin={handleCollectCoin}
                  onCollectMystery={handleCollectMystery}
                  onBreakCrate={handleBreakCrate}
                  onHitObstacle={handleHitObstacle}
                  activePowers={activePowers}
                  isHybridOverlay={activeGame === 'hybrid'}
                  overlayContent={
                    activeGame === 'hybrid' ? (
                      <BlockBlastBoard
                        zoneId={currentZone.id}
                        disabled={isPaused}
                        resetSignal={resetSignal}
                        onMatchEffects={handleMatchEffects}
                        onBoardJammed={handleBoardJammed}
                      />
                    ) : null
                  }
                />
              </div>
            )}

            {activeGame === 'puzzle' && (
              <div className="stage-component-wrap is-fullscreen">
                <BlockPuzzleBoard
                  zoneId={currentZone.id}
                  disabled={isPaused}
                  resetSignal={resetSignal}
                  onMatchEffects={handleMatchEffects}
                />
              </div>
            )}
          </main>
        </>
      )}

      {/* Garage Modal */}
      {modal === 'garage' && (
        <GarageModal
          coins={save.coins}
          unlockedRiders={save.unlockedRiders}
          unlockedScooters={save.unlockedScooters}
          selectedRiderId={save.selectedRiderId}
          selectedScooterId={save.selectedScooterId}
          onSelectRider={(id) => {
            soundEngine.playSwap();
            setSave((sv) => ({ ...sv, selectedRiderId: id }));
          }}
          onUnlockRider={(r) => {
            if (save.coins < r.cost) return;
            soundEngine.playWin();
            setSave((sv) => ({
              ...sv,
              coins: sv.coins - r.cost,
              unlockedRiders: [...sv.unlockedRiders, r.id],
              selectedRiderId: r.id,
            }));
          }}
          onSelectScooter={(id) => {
            soundEngine.playSwap();
            setSave((sv) => ({ ...sv, selectedScooterId: id }));
          }}
          onUnlockScooter={(sc) => {
            if (save.coins < sc.cost) return;
            soundEngine.playWin();
            setSave((sv) => ({
              ...sv,
              coins: sv.coins - sc.cost,
              unlockedScooters: [...sv.unlockedScooters, sc.id],
              selectedScooterId: sc.id,
            }));
          }}
          onClose={() => setModal(null)}
        />
      )}

      {/* Stage Select Modal */}
      {modal === 'stages' && (
        <StageSelectModal
          currentStageId={stageId}
          completedStages={save.completedStages}
          bestEndlessDist={save.bestEndlessDist}
          bestScore={save.bestScore}
          onSelectStage={(id) => {
            setModal(null);
            startFreshRun(id);
          }}
          onClose={() => setModal(null)}
        />
      )}

      {/* Win/Loss Modal */}
      {runOutcome !== null && activeGame !== 'lobby' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center', maxWidth: 420 }}>
            <div style={{ fontSize: '3rem', marginBottom: 6 }}>
              {runOutcome === 'win' ? '🎉' : '🩹'}
            </div>
            <h2 className="modal-title" style={{ marginBottom: 6 }}>
              {runOutcome === 'win' ? 'Stage Cleared!' : 'Game Over!'}
            </h2>
            <p style={{ color: 'var(--muted)', fontWeight: 700, margin: '0 0 14px' }}>
              {runOutcome === 'win'
                ? `Awesome play! You earned +${currentStage.rewardCoins} bonus Toybox Coins!`
                : 'Good try! Hit restart to jump back into action or test another game mode.'}
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                background: '#f6f4ff',
                padding: 12,
                borderRadius: 16,
                marginBottom: 16,
                fontWeight: 800,
              }}
            >
              <div>🏆 Score: {score.toLocaleString()}</div>
              <div>
                {activeGame === 'puzzle'
                  ? `🧩 Pops: ${stageProgress.fruit + stageProgress.veggie + stageProgress.toy + stageProgress.animal}`
                  : `🛴 Distance: ${distance}m`}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pill-btn"
                onClick={() => startFreshRun(stageId)}
              >
                🔄 Play Again
              </button>
              {runOutcome === 'win' && nextStage && (
                <button
                  type="button"
                  className="pill-btn primary"
                  onClick={() => startFreshRun(nextStage.id)}
                >
                  Next Stage ▶
                </button>
              )}
              <button
                type="button"
                className="pill-btn gold"
                onClick={handleBackToLobby}
              >
                🏠 Multi Game Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
