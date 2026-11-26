import React from 'react';
import { RIDERS, SCOOTERS } from '../data/gameData';

export default function GarageModal({
  coins,
  unlockedRiders,
  unlockedScooters,
  selectedRiderId,
  selectedScooterId,
  onSelectRider,
  onUnlockRider,
  onSelectScooter,
  onUnlockScooter,
  onClose,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🎨 Animal &amp; Scooter Garage</h2>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)' }}>
              Your Toybox Wallet: <strong>🪙 {coins} coins</strong>
            </div>
          </div>
          <button type="button" className="pill-btn" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <h3 style={{ margin: '10px 0 8px', fontSize: '0.96rem' }}>🐾 Choose Your Animal Rider</h3>
        <div className="card-grid-2">
          {RIDERS.map((r) => {
            const owned = unlockedRiders.includes(r.id);
            const equipped = selectedRiderId === r.id;
            const canBuy = coins >= r.cost;
            return (
              <button
                key={r.id}
                type="button"
                className={`choice-card ${equipped ? 'selected' : ''}`}
                onClick={() => {
                  if (owned) onSelectRider(r.id);
                  else if (canBuy) onUnlockRider(r);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 900, fontSize: '0.95rem' }}>
                    {r.emoji} {r.name}
                  </span>
                  {equipped ? (
                    <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#ff476f' }}>EQUIPPED</span>
                  ) : owned ? (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1eb858' }}>OWNED</span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 900, color: canBuy ? '#b37400' : '#9b95b3' }}>
                      🪙 {r.cost}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>{r.perk}</div>
              </button>
            );
          })}
        </div>

        <h3 style={{ margin: '16px 0 8px', fontSize: '0.96rem' }}>🛴 Choose Your Blocky Scooter</h3>
        <div className="card-grid-2">
          {SCOOTERS.map((sc) => {
            const owned = unlockedScooters.includes(sc.id);
            const equipped = selectedScooterId === sc.id;
            const canBuy = coins >= sc.cost;
            return (
              <button
                key={sc.id}
                type="button"
                className={`choice-card ${equipped ? 'selected' : ''}`}
                onClick={() => {
                  if (owned) onSelectScooter(sc.id);
                  else if (canBuy) onUnlockScooter(sc);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 900, fontSize: '0.95rem' }}>
                    {sc.emoji} {sc.name}
                  </span>
                  {equipped ? (
                    <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#ff476f' }}>EQUIPPED</span>
                  ) : owned ? (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1eb858' }}>OWNED</span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 900, color: canBuy ? '#b37400' : '#9b95b3' }}>
                      🪙 {sc.cost}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>{sc.perk}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
