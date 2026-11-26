import React from 'react';
import { STAGES } from '../data/gameData';

export default function StageSelectModal({
  currentStageId,
  completedStages,
  bestEndlessDist,
  bestScore,
  onSelectStage,
  onClose,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🗺️ Worlds &amp; Stages</h2>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--muted)' }}>
              Best Score: <strong>🏆 {bestScore.toLocaleString()}</strong> · Endless Record:{' '}
              <strong>🛴 {bestEndlessDist}m</strong>
            </div>
          </div>
          <button type="button" className="pill-btn" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div className="card-grid-2">
          {STAGES.map((st) => {
            const isCurrent = st.id === currentStageId;
            const isDone = completedStages.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                className={`choice-card ${isCurrent ? 'selected' : ''}`}
                onClick={() => onSelectStage(st.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 900, fontSize: '0.92rem' }}>{st.title}</span>
                  {isDone && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#1eb858' }}>★ CLEARED</span>
                  )}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>{st.subtitle}</div>
                <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#581fb0' }}>
                  🎯 {st.goalLabel}
                  {st.rewardCoins > 0 ? ` · +${st.rewardCoins}🪙` : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
