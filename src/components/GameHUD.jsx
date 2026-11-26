import React from 'react';

export default function GameHUD({
  score,
  distance,
  hearts,
  maxHearts,
  feverPct,
  coins,
  stage,
  stageProgress,
  isPaused,
  muted,
  activeGame,
  smartSteer,
  onToggleSmartSteer,
  onTogglePause,
  onRestart,
  onOpenStages,
  onOpenGarage,
  onToggleMute,
  onBackToLobby,
}) {
  const goalPct = stage.targetDistance
    ? Math.min(100, Math.round((distance / stage.targetDistance) * 100))
    : 0;

  const cubesCount =
    (stageProgress.fruit || 0) +
    (stageProgress.veggie || 0) +
    (stageProgress.toy || 0) +
    (stageProgress.animal || 0);

  let subGoalText = stage.goalLabel;
  if (activeGame === 'scooter') {
    subGoalText = stage.targetDistance
      ? `Goal: ${stage.targetDistance}m · Pickups: ${cubesCount}`
      : `Endless Record Run · Pickups: ${cubesCount}`;
  } else if (stage.goalType === 'fruit') {
    subGoalText = `🍓 Fruits: ${Math.min(stageProgress.fruit, stage.goalCount)}/${stage.goalCount}`;
  } else if (stage.goalType === 'veggie') {
    subGoalText = `🥦 Veggies: ${Math.min(stageProgress.veggie, stage.goalCount)}/${stage.goalCount}`;
  } else if (stage.goalType === 'toy') {
    subGoalText = `🚀 Toys: ${Math.min(stageProgress.toy, stage.goalCount)}/${stage.goalCount}`;
  } else if (stage.goalType === 'animal') {
    subGoalText = `🐼 Animals: ${Math.min(stageProgress.animal, stage.goalCount)}/${stage.goalCount}`;
  } else if (stage.goalType === 'coins') {
    subGoalText = `🪙 Track Coins: ${Math.min(stageProgress.trackCoins, stage.goalCount)}/${stage.goalCount}`;
  }

  return (
    <div className="hud-wrapper">
      <div className="hud-action-bar">
        <span className="hud-stage-pill">{stage.title}</span>
        <div className="hud-action-btns">
          {(activeGame === 'scooter' || activeGame === 'hybrid') && (
            <button
              type="button"
              className={`pill-btn tiny ${smartSteer ? 'active' : ''}`}
              onClick={onToggleSmartSteer}
              title="Toggle Auto Steer Assist"
            >
              {smartSteer ? '🤖 Assist ON' : '🎮 Manual'}
            </button>
          )}
          <button type="button" className="pill-btn tiny" onClick={onTogglePause}>
            {isPaused ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button type="button" className="pill-btn tiny" onClick={onRestart}>
            🔄 Restart
          </button>
          <button type="button" className="pill-btn tiny gold" onClick={onOpenStages}>
            🗺️ Stages
          </button>
          <button type="button" className="pill-btn tiny" onClick={onOpenGarage}>
            🎨 Garage
          </button>
          <button type="button" className="pill-btn tiny" onClick={onToggleMute} aria-label="Toggle sound">
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" className="pill-btn tiny primary" onClick={onBackToLobby}>
            🏠 Menu
          </button>
        </div>
      </div>

      <div className="hud-strip">
        <div className="hud-card">
          <span className="hud-label">Score</span>
          <span className="hud-value">🏆 {score.toLocaleString()}</span>
        </div>

        <div className="hud-card">
          <span className="hud-label">
            {stage.targetDistance ? `Goal ${stage.targetDistance}m` : 'Distance'}
          </span>
          <span className="hud-value">🛴 {distance}m</span>
          {stage.targetDistance ? (
            <div className="meter-track">
              <div
                className="meter-fill"
                style={{
                  width: `${goalPct}%`,
                  background: 'linear-gradient(90deg, #4ec3ff, #2ed573)',
                }}
              />
            </div>
          ) : null}
          <span className="hud-sub">{subGoalText}</span>
        </div>

        <div className="hud-card">
          <span className="hud-label">Hearts</span>
          <span className="hud-value" style={{ letterSpacing: '1px' }}>
            {Array.from({ length: maxHearts }, (_, i) => (i < hearts ? '❤️' : '🤍')).join('')}
          </span>
        </div>

        <div className="hud-card">
          <span className="hud-label">Fever {Math.round(feverPct)}%</span>
          <div className="meter-track" style={{ height: 8 }}>
            <div
              className="meter-fill"
              style={{
                width: `${Math.min(100, feverPct)}%`,
                background: 'linear-gradient(90deg, #ff476f, #ffc312, #2ed573, #1e90ff, #9b59b6)',
              }}
            />
          </div>
          <span className="hud-sub">Fill for Rainbow Road!</span>
        </div>

        <div className="hud-card">
          <span className="hud-label">Coins</span>
          <span className="hud-value">🪙 {coins}</span>
        </div>
      </div>
    </div>
  );
}
