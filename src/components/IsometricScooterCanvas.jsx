import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';

function createIsoProjector(w, h, isHybridOverlay = false) {
  const aspect = w / Math.max(1, h);
  const isNarrow = aspect < 1.05;
  const tPortrait = Math.max(0, Math.min(1, (1.15 - aspect) / 0.65));

  const baseUnit = isNarrow
    ? Math.max(36, Math.min(w / 6.3, h / 10.4))
    : Math.min(w / 13.4, h / 7.1);
  const unit = isHybridOverlay && isNarrow ? baseUnit * 0.74 : baseUnit;

  // Smoothly steepen the diagonal isometric road on tall screens so it fills bottom-to-top cleanly
  const UX = unit * (0.86 - tPortrait * 0.42);
  const UY = unit * (0.44 + tPortrait * 0.34);
  const VX = unit * (0.82 - tPortrait * 0.04);
  const VY = unit * (0.40 - tPortrait * 0.08);
  const ZSCALE = unit * 0.96;

  const originX = isNarrow
    ? w * (isHybridOverlay ? 0.37 : 0.34)
    : w * (isHybridOverlay ? 0.22 : 0.25);
  const originY = isNarrow
    ? h * (isHybridOverlay ? 0.40 : 0.72)
    : h * (isHybridOverlay ? 0.66 : 0.73);

  const horizonY = Math.round(h * (isNarrow ? (isHybridOverlay ? 0.11 : 0.16) : 0.20));

  return {
    unit,
    horizonY,
    originX,
    originY,
    project(u, v, z = 0) {
      return {
        x: originX + u * UX + v * VX,
        y: originY - u * UY + v * VY - z * ZSCALE,
      };
    },
  };
}

function drawPoly(ctx, pts, fill, stroke = null, lineWidth = 1.2) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawIsoBox(ctx, iso, u, v, z, hu, hv, hz, topCol, leftCol, rightCol, stroke = 'rgba(43,34,64,0.22)') {
  const p000 = iso.project(u - hu, v - hv, z);
  const p010 = iso.project(u - hu, v + hv, z);
  const p110 = iso.project(u + hu, v + hv, z);

  const p001 = iso.project(u - hu, v - hv, z + hz);
  const p011 = iso.project(u - hu, v + hv, z + hz);
  const p111 = iso.project(u + hu, v + hv, z + hz);
  const p101 = iso.project(u + hu, v - hv, z + hz);

  // Left-front face (-u)
  drawPoly(ctx, [p000, p010, p011, p001], leftCol, stroke);
  // Right-front face (+v)
  drawPoly(ctx, [p010, p110, p111, p011], rightCol, stroke);
  // Top face (+z)
  drawPoly(ctx, [p001, p011, p111, p101], topCol, stroke);
}

function drawIsoShadow(ctx, iso, u, v, hu, hv, alpha = 0.22) {
  const pts = [
    iso.project(u - hu, v - hv, 0.01),
    iso.project(u - hu, v + hv, 0.01),
    iso.project(u + hu, v + hv, 0.01),
    iso.project(u + hu, v - hv, 0.01),
  ];
  drawPoly(ctx, pts, `rgba(38, 28, 66, ${alpha})`, null);
}

function drawRoadsideProp(ctx, iso, prop) {
  const { u, v, style, variant } = prop;
  drawIsoShadow(ctx, iso, u, v, 0.42, 0.42, 0.16);

  if (style === 'orchard') {
    if (variant % 2 === 0) {
      drawIsoBox(ctx, iso, u, v, 0, 0.16, 0.16, 0.72, '#9e6b43', '#805230', '#633d21');
      drawIsoBox(ctx, iso, u, v, 0.7, 0.48, 0.48, 0.56, '#5cd669', '#3bba49', '#299435');
      drawIsoBox(ctx, iso, u, v, 1.24, 0.34, 0.34, 0.35, '#76e882', '#4cd97b', '#33ab5a');
      drawIsoBox(ctx, iso, u - 0.36, v + 0.25, 0.85, 0.11, 0.11, 0.18, '#ff6b8b', '#ff3b6b', '#c9224e');
      drawIsoBox(ctx, iso, u + 0.12, v + 0.38, 1.0, 0.11, 0.11, 0.18, '#ffd952', '#f7a400', '#c27400');
    } else {
      drawIsoBox(ctx, iso, u, v, 0, 0.36, 0.36, 0.34, '#2ed573', '#22b35c', '#158a43');
      drawIsoBox(ctx, iso, u, v, 0.34, 0.3, 0.3, 0.42, '#ff6b8b', '#ff3b6b', '#c9224e');
    }
  } else if (style === 'veggie') {
    if (variant % 2 === 0) {
      drawIsoBox(ctx, iso, u, v, 0, 0.26, 0.26, 0.55, '#ffa042', '#ff7f2a', '#c9580c');
      drawIsoBox(ctx, iso, u, v, 0.55, 0.34, 0.34, 0.35, '#ffad5c', '#ff8f3a', '#d96414');
      drawIsoBox(ctx, iso, u, v, 0.9, 0.22, 0.22, 0.42, '#5ce67d', '#2ed573', '#199e4c');
    } else {
      drawIsoBox(ctx, iso, u, v, 0, 0.38, 0.38, 0.48, '#ffb04f', '#ff8b2b', '#cc5f0a');
      drawIsoBox(ctx, iso, u, v, 0.48, 0.1, 0.1, 0.2, '#4cd97b', '#2ed573', '#199e4c');
    }
  } else if (style === 'toybox') {
    const colors = [
      ['#ff6b8b', '#ff3b6b', '#c9224e'],
      ['#4ec3ff', '#1d8cf8', '#0e64c4'],
      ['#ffd952', '#f7a400', '#c27400'],
    ];
    const c1 = colors[variant % 3];
    const c2 = colors[(variant + 1) % 3];
    drawIsoBox(ctx, iso, u, v, 0, 0.4, 0.4, 0.5, c1[0], c1[1], c1[2]);
    drawIsoBox(ctx, iso, u, v, 0.5, 0.32, 0.32, 0.48, c2[0], c2[1], c2[2]);
    drawIsoBox(ctx, iso, u - 0.12, v + 0.12, 0.98, 0.1, 0.1, 0.1, c2[0], c2[1], c2[2]);
    drawIsoBox(ctx, iso, u + 0.12, v - 0.12, 0.98, 0.1, 0.1, 0.1, c2[0], c2[1], c2[2]);
  } else {
    if (variant % 2 === 0) {
      drawIsoBox(ctx, iso, u, v, 0, 0.24, 0.24, 0.48, '#fff7ed', '#f3e5d8', '#deccb8');
      drawIsoBox(ctx, iso, u, v, 0.48, 0.44, 0.44, 0.38, '#ff6b8b', '#ff3b6b', '#c9224e');
      drawIsoBox(ctx, iso, u - 0.15, v + 0.15, 0.86, 0.1, 0.1, 0.08, '#ffffff', '#f4f0ff', '#e4ddf5');
    } else {
      drawIsoBox(ctx, iso, u, v, 0, 0.32, 0.32, 0.52, '#c89bff', '#9b59b6', '#72348c');
      drawIsoBox(ctx, iso, u - 0.16, v - 0.14, 0.52, 0.08, 0.08, 0.26, '#e5ccff', '#b975ff', '#8645eb');
      drawIsoBox(ctx, iso, u + 0.16, v - 0.14, 0.52, 0.08, 0.08, 0.26, '#e5ccff', '#b975ff', '#8645eb');
    }
  }
}

function drawTrackEntity(ctx, iso, ent, time) {
  const { u, v, kind } = ent;
  const bob = Math.sin(time * 5.2 + ent.seed) * 0.12;

  if (kind === 'crate') {
    drawIsoShadow(ctx, iso, u, v, 0.36, 0.36, 0.24);
    drawIsoBox(ctx, iso, u, v, 0, 0.33, 0.33, 0.62, '#ffd08a', '#e8a856', '#c28031');
    drawIsoBox(ctx, iso, u, v, 0.62, 0.24, 0.24, 0.12, '#ff6b8b', '#ff3b6b', '#c9224e');
  } else if (kind === 'cone') {
    drawIsoShadow(ctx, iso, u, v, 0.28, 0.28, 0.22);
    drawIsoBox(ctx, iso, u, v, 0, 0.3, 0.3, 0.16, '#ff8f3a', '#e86a17', '#b84c04');
    drawIsoBox(ctx, iso, u, v, 0.16, 0.22, 0.22, 0.24, '#ffffff', '#edf2ff', '#d5dff5');
    drawIsoBox(ctx, iso, u, v, 0.4, 0.14, 0.14, 0.24, '#ff8f3a', '#e86a17', '#b84c04');
  } else if (kind === 'puddle') {
    const pts = [
      iso.project(u - 0.38, v - 0.38, 0.02),
      iso.project(u - 0.38, v + 0.38, 0.02),
      iso.project(u + 0.38, v + 0.38, 0.02),
      iso.project(u + 0.38, v - 0.38, 0.02),
    ];
    drawPoly(ctx, pts, 'rgba(52, 172, 224, 0.78)', 'rgba(255,255,255,0.65)', 1.5);
  } else if (kind === 'ball') {
    drawIsoShadow(ctx, iso, u, v, 0.32, 0.32, 0.22);
    const bounce = Math.abs(Math.sin(time * 4.5 + ent.seed)) * 0.25;
    drawIsoBox(ctx, iso, u, v, bounce, 0.3, 0.3, 0.56, '#ff85a2', '#4ec3ff', '#ffd952');
  } else if (kind === 'coin') {
    drawIsoShadow(ctx, iso, u, v, 0.18, 0.18, 0.15);
    const spinW = 0.1 + Math.abs(Math.cos(time * 4 + ent.seed)) * 0.12;
    drawIsoBox(ctx, iso, u, v, 0.28 + bob, spinW, 0.2, 0.36, '#fff078', '#ffd32a', '#e09f00');
  } else if (kind === 'mystery') {
    drawIsoShadow(ctx, iso, u, v, 0.28, 0.28, 0.2);
    const themeCols = {
      fruit: ['#ff8fa8', '#ff476f', '#c9224e'],
      veggie: ['#7bed9f', '#2ed573', '#169c4b'],
      toy: ['#70d6ff', '#1e90ff', '#0c60b8'],
      animal: ['#d29bff', '#9b59b6', '#692d82'],
    };
    const cols = themeCols[ent.theme] || themeCols.toy;
    drawIsoBox(ctx, iso, u, v, 0.24 + bob, 0.25, 0.25, 0.48, cols[0], cols[1], cols[2]);
    drawIsoBox(ctx, iso, u, v, 0.72 + bob, 0.12, 0.12, 0.12, '#fff7a8', '#ffd32a', '#d48d00');
  }
}

function drawScooterAndRider(ctx, iso, state, rider, scooter, time) {
  const { lanePos, jumpZ, flipSpin, shieldTimer, nitroTimer, magnetTimer, feverTimer, buddyTimer, hurtTimer } = state;
  const u = 0;
  const v = lanePos;

  if (hurtTimer > 0 && Math.floor(hurtTimer * 18) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  const shadowScale = Math.max(0.45, 1 - jumpZ * 0.28);
  drawIsoShadow(ctx, iso, u, v, 0.44 * shadowScale, 0.28 * shadowScale, 0.26 * shadowScale);

  if (magnetTimer > 0) {
    const pulse = (time * 2.2) % 1;
    const rad = 0.6 + pulse * 1.1;
    const pts = [
      iso.project(u - rad, v - rad, 0.04),
      iso.project(u - rad, v + rad, 0.04),
      iso.project(u + rad, v + rad, 0.04),
      iso.project(u + rad, v - rad, 0.04),
    ];
    drawPoly(ctx, pts, null, `rgba(30, 144, 255, ${(1 - pulse) * 0.75})`, 2.2);
  }

  const zBase = jumpZ + Math.sin(time * 14) * 0.025 + Math.abs(Math.sin(flipSpin)) * 0.18;

  // Wheels
  drawIsoBox(ctx, iso, u - 0.28, v, zBase, 0.13, 0.09, 0.22, '#4a4466', scooter.wheelColor, '#191626');
  drawIsoBox(ctx, iso, u + 0.28, v, zBase, 0.13, 0.09, 0.22, '#4a4466', scooter.wheelColor, '#191626');

  // Scooter deck
  drawIsoBox(
    ctx,
    iso,
    u,
    v,
    zBase + 0.14,
    0.42,
    0.18,
    0.13,
    feverTimer > 0 ? '#ffd952' : scooter.deckTop,
    scooter.deckLeft,
    scooter.deckRight
  );

  // Scooter stem & handlebar
  drawIsoBox(ctx, iso, u + 0.28, v, zBase + 0.27, 0.06, 0.06, 0.52, scooter.stemColor, scooter.stemColor, scooter.deckRight);
  drawIsoBox(ctx, iso, u + 0.28, v, zBase + 0.76, 0.06, 0.26, 0.09, '#ffffff', scooter.stemColor, scooter.deckRight);

  const tilt = flipSpin > 0 ? Math.sin(flipSpin * Math.PI * 2) * 0.18 : 0;
  const rZ = zBase + 0.27 + Math.abs(tilt) * 0.25;

  // Torso
  drawIsoBox(ctx, iso, u - 0.04, v, rZ, 0.18, 0.18, 0.34, rider.bodyTop, rider.bodyLeft, rider.bodyRight);
  // Scarf / Collar accent
  drawIsoBox(ctx, iso, u - 0.02, v, rZ + 0.3, 0.19, 0.19, 0.09, rider.accent, rider.accent, rider.bodyRight);
  // Head
  drawIsoBox(ctx, iso, u - 0.02, v, rZ + 0.39, 0.22, 0.22, 0.38, rider.bodyTop, rider.bodyLeft, rider.bodyRight);

  // Cute Ears
  const earH = rider.id === 'bunny' ? 0.34 : 0.15;
  drawIsoBox(ctx, iso, u - 0.04, v - 0.15, rZ + 0.77, 0.07, 0.07, earH, rider.earColor, rider.earColor, rider.bodyRight);
  drawIsoBox(ctx, iso, u - 0.04, v + 0.15, rZ + 0.77, 0.07, 0.07, earH, rider.earColor, rider.earColor, rider.bodyRight);

  // Face
  const eye1 = iso.project(u + 0.11, v + 0.23, rZ + 0.59);
  const eye2 = iso.project(u - 0.05, v + 0.23, rZ + 0.59);
  ctx.fillStyle = '#221b38';
  ctx.beginPath();
  ctx.arc(eye1.x, eye1.y, Math.max(2, iso.unit * 0.065), 0, Math.PI * 2);
  ctx.arc(eye2.x, eye2.y, Math.max(2, iso.unit * 0.065), 0, Math.PI * 2);
  ctx.fill();

  const cheek = iso.project(u - 0.12, v + 0.23, rZ + 0.51);
  ctx.fillStyle = rider.cheekColor;
  ctx.beginPath();
  ctx.arc(cheek.x, cheek.y, Math.max(1.8, iso.unit * 0.055), 0, Math.PI * 2);
  ctx.fill();

  // Animal Buddies
  if (buddyTimer > 0) {
    const bBounce1 = Math.abs(Math.sin(time * 9)) * 0.22;
    const bBounce2 = Math.abs(Math.sin(time * 9 + 1.5)) * 0.22;
    const b1v = Math.max(-1.35, v - 0.65);
    const b2v = Math.min(1.35, v + 0.65);
    drawIsoShadow(ctx, iso, -0.55, b1v, 0.16, 0.16, 0.18);
    drawIsoBox(ctx, iso, -0.55, b1v, bBounce1, 0.14, 0.14, 0.26, '#fff37a', '#ffd32a', '#d48d00');
    drawIsoShadow(ctx, iso, -0.65, b2v, 0.16, 0.16, 0.18);
    drawIsoBox(ctx, iso, -0.65, b2v, bBounce2, 0.14, 0.14, 0.26, '#7bed9f', '#2ed573', '#199e4c');
  }

  // Nitro flame
  if (nitroTimer > 0 || feverTimer > 0) {
    const flameLen = 0.28 + Math.random() * 0.25;
    drawIsoBox(
      ctx,
      iso,
      u - 0.65,
      v,
      zBase + 0.12,
      flameLen,
      0.11,
      0.16,
      '#fff078',
      feverTimer > 0 ? '#4ec3ff' : '#ff476f',
      '#ff8f3a',
      null
    );
  }

  // Shield Dome
  if (shieldTimer > 0) {
    const center = iso.project(u, v, zBase + 0.55);
    const rPx = iso.unit * 1.15;
    const grad = ctx.createRadialGradient(center.x - rPx * 0.25, center.y - rPx * 0.25, rPx * 0.1, center.x, center.y, rPx);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    grad.addColorStop(0.7, 'rgba(46, 213, 115, 0.22)');
    grad.addColorStop(1, 'rgba(46, 213, 115, 0.55)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(center.x, center.y, rPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}

export default function IsometricScooterCanvas({
  zone,
  rider,
  scooter,
  smartSteer,
  paused,
  powerQueue,
  onConsumePowerQueue,
  resetSignal,
  obstacleRate,
  onProgressTick,
  onCollectCoin,
  onCollectMystery,
  onBreakCrate,
  onHitObstacle,
  activePowers,
  isHybridOverlay = false,
  overlayContent = null,
}) {
  const canvasRef = useRef(null);
  const simRef = useRef({
    distance: 0,
    laneTarget: 1,
    lanePos: 0,
    jumpZ: 0,
    jumpVel: 0,
    flipSpin: 0,
    nitroTimer: 0,
    shieldTimer: 0,
    magnetTimer: 0,
    buddyTimer: 0,
    feverTimer: 0,
    hurtTimer: 0,
    lastManualSteerTime: -10,
    entities: [],
    props: [],
    particles: [],
    nextSpawnDist: 8,
    nextPropDist: 0,
    nextGateDist: 320,
    gates: [],
    time: 0,
  });

  const callbacksRef = useRef({
    onProgressTick,
    onCollectCoin,
    onCollectMystery,
    onBreakCrate,
    onHitObstacle,
    onConsumePowerQueue,
  });
  callbacksRef.current = {
    onProgressTick,
    onCollectCoin,
    onCollectMystery,
    onBreakCrate,
    onHitObstacle,
    onConsumePowerQueue,
  };

  const configRef = useRef({ zone, rider, scooter, smartSteer, paused, obstacleRate, isHybridOverlay });
  configRef.current = { zone, rider, scooter, smartSteer, paused, obstacleRate, isHybridOverlay };

  useEffect(() => {
    const s = simRef.current;
    s.distance = 0;
    s.laneTarget = 1;
    s.lanePos = 0;
    s.jumpZ = 0;
    s.jumpVel = 0;
    s.flipSpin = 0;
    s.nitroTimer = 0;
    s.shieldTimer = 0;
    s.magnetTimer = 0;
    s.buddyTimer = 0;
    s.feverTimer = 0;
    s.hurtTimer = 0;
    s.lastManualSteerTime = -10;
    s.entities = [];
    s.props = [];
    s.particles = [];
    s.nextSpawnDist = 4;
    s.nextPropDist = 0;
    s.nextGateDist = 220;
    s.gates = [];
  }, [resetSignal]);

  useEffect(() => {
    if (!powerQueue || powerQueue.length === 0) return;
    const s = simRef.current;
    const { rider: curRider } = configRef.current;

    for (const evt of powerQueue) {
      if (evt.kind === 'nitro') {
        s.nitroTimer = Math.max(s.nitroTimer, 3.2) + 0.6;
        soundEngine.playNitro();
      } else if (evt.kind === 'shield') {
        s.shieldTimer = Math.max(s.shieldTimer, 5.5);
        soundEngine.playShield();
      } else if (evt.kind === 'jump') {
        s.jumpVel = Math.max(s.jumpVel, 5.8 * curRider.bonusJump);
        s.flipSpin = 1;
        s.magnetTimer = Math.max(s.magnetTimer, 6.0);
        soundEngine.playJump();
      } else if (evt.kind === 'buddy') {
        s.buddyTimer = Math.max(s.buddyTimer, 6.5);
      } else if (evt.kind === 'coinRain') {
        for (let i = 0; i < 6; i++) {
          s.entities.push({
            id: Math.random(),
            u: 3.5 + i * 1.4,
            v: (i % 3) - 1,
            kind: 'coin',
            seed: Math.random() * 10,
          });
        }
      } else if (evt.kind === 'fever') {
        s.feverTimer = Math.max(s.feverTimer, 8.5);
        s.shieldTimer = Math.max(s.shieldTimer, 8.5);
        s.magnetTimer = Math.max(s.magnetTimer, 8.5);
        s.buddyTimer = Math.max(s.buddyTimer, 8.5);
        for (let i = 0; i < 9; i++) {
          s.entities.push({
            id: Math.random(),
            u: 3 + i * 1.2,
            v: (i % 3) - 1,
            kind: 'coin',
            seed: Math.random() * 10,
          });
        }
      } else if (evt.kind === 'blastAhead') {
        s.entities = s.entities.map((ent) => {
          if (['crate', 'cone', 'puddle', 'ball'].includes(ent.kind) && ent.u > 0 && ent.u < 14) {
            return { ...ent, kind: 'coin' };
          }
          return ent;
        });
      }
    }

    callbacksRef.current.onConsumePowerQueue();
  }, [powerQueue]);

  const steerLane = (delta) => {
    if (configRef.current.paused) return;
    const s = simRef.current;
    s.laneTarget = Math.max(0, Math.min(2, s.laneTarget + delta));
    s.lastManualSteerTime = s.time;
    soundEngine.playSwap();
  };

  const setLaneDirect = (laneIdx) => {
    if (configRef.current.paused) return;
    const s = simRef.current;
    s.laneTarget = Math.max(0, Math.min(2, laneIdx));
    s.lastManualSteerTime = s.time;
  };

  const triggerHop = () => {
    if (configRef.current.paused) return;
    const s = simRef.current;
    if (s.jumpZ <= 0.04) {
      s.jumpVel = 5.2 * configRef.current.rider.bonusJump;
      soundEngine.playJump();
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (configRef.current.paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        steerLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        steerLane(1);
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        triggerHop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const spawnParticles = (u, v, z, colors, count = 8) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        s.particles.push({
          u,
          v,
          z,
          vu: (Math.random() - 0.5) * 3,
          vv: (Math.random() - 0.5) * 3,
          vz: 1.5 + Math.random() * 3.5,
          life: 0.45 + Math.random() * 0.35,
          color: colors[i % colors.length],
          size: 0.08 + Math.random() * 0.08,
        });
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const targetW = Math.floor(rect.width * dpr);
          const targetH = Math.floor(rect.height * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
        }

        const ctx = canvas.getContext('2d');
        const w = rect.width;
        const h = rect.height;

        ctx.save();
        ctx.scale(dpr, dpr);

        const s = simRef.current;
        const {
          zone: curZone,
          rider: curRider,
          scooter: curScooter,
          smartSteer: autoSteer,
          paused: isPaused,
          obstacleRate: obsRate,
          isHybridOverlay: hybridMode,
        } = configRef.current;

        if (!isPaused) {
          s.time += dt;
          s.nitroTimer = Math.max(0, s.nitroTimer - dt);
          s.shieldTimer = Math.max(0, s.shieldTimer - dt);
          s.magnetTimer = Math.max(0, s.magnetTimer - dt);
          s.buddyTimer = Math.max(0, s.buddyTimer - dt);
          s.feverTimer = Math.max(0, s.feverTimer - dt);
          s.hurtTimer = Math.max(0, s.hurtTimer - dt);

          const baseSpeed = 4.6 * (1 + curScooter.speedBonus);
          const boostMult = s.feverTimer > 0 ? 1.85 : s.nitroTimer > 0 ? 1.52 : 1.0;
          const speed = baseSpeed * boostMult;
          const du = speed * dt;
          s.distance += du * 4.5;

          if (autoSteer && s.time - s.lastManualSteerTime > 1.15) {
            const curV = s.laneTarget - 1;
            const hazardAhead = s.entities.find(
              (e) =>
                ['crate', 'cone', 'puddle', 'ball'].includes(e.kind) &&
                e.u > 0.5 &&
                e.u < 3.6 &&
                Math.abs(e.v - curV) < 0.45
            );
            if (hazardAhead && s.shieldTimer <= 0 && s.feverTimer <= 0 && s.jumpZ <= 0.1) {
              const safeLanes = [0, 1, 2].filter((ln) => {
                const lv = ln - 1;
                return !s.entities.some(
                  (e) =>
                    ['crate', 'cone', 'puddle', 'ball'].includes(e.kind) &&
                    e.u > 0.2 &&
                    e.u < 3.4 &&
                    Math.abs(e.v - lv) < 0.45
                );
              });
              if (safeLanes.length > 0) {
                safeLanes.sort((a, b) => Math.abs(a - s.laneTarget) - Math.abs(b - s.laneTarget));
                s.laneTarget = safeLanes[0];
              } else {
                triggerHop();
              }
            }
          }

          const targetV = s.laneTarget - 1;
          s.lanePos += (targetV - s.lanePos) * Math.min(1, dt * 11);

          if (s.jumpZ > 0 || s.jumpVel !== 0) {
            s.jumpZ += s.jumpVel * dt;
            s.jumpVel -= 14.5 * dt;
            if (s.jumpZ <= 0) {
              s.jumpZ = 0;
              s.jumpVel = 0;
              s.flipSpin = 0;
            } else if (s.flipSpin > 0) {
              s.flipSpin = Math.max(0, s.flipSpin - dt * 1.8);
            }
          }

          if (Math.random() < (s.nitroTimer > 0 || s.feverTimer > 0 ? 0.85 : 0.35)) {
            s.particles.push({
              u: -0.45,
              v: s.lanePos,
              z: s.jumpZ + 0.1,
              vu: -1.6 - Math.random(),
              vv: (Math.random() - 0.5) * 0.6,
              vz: 0.4 + Math.random() * 0.8,
              life: 0.35,
              color: curScooter.trailColors[Math.floor(Math.random() * curScooter.trailColors.length)],
              size: s.feverTimer > 0 ? 0.13 : 0.08,
            });
          }

          s.nextPropDist -= du;
          if (s.nextPropDist <= 0) {
            s.nextPropDist = 2.4 + Math.random() * 1.1;
            const variant = Math.floor(Math.random() * 6);
            s.props.push({ u: 16.5, v: -2.9, style: curZone.propStyle, variant });
            s.props.push({ u: 17.5, v: 2.9, style: curZone.propStyle, variant: variant + 1 });
          }

          s.nextSpawnDist -= du;
          if (s.nextSpawnDist <= 0) {
            s.nextSpawnDist = (4.8 + Math.random() * 2.6) / Math.max(0.7, obsRate);
            const lane = Math.floor(Math.random() * 3) - 1;
            const roll = Math.random();

            if (roll < 0.52) {
              for (let k = 0; k < 3; k++) {
                s.entities.push({
                  id: Math.random(),
                  u: 16.5 + k * 1.1,
                  v: lane,
                  kind: 'coin',
                  seed: k * 0.9,
                });
              }
            } else if (roll < 0.70) {
              const themes = ['fruit', 'veggie', 'toy', 'animal', 'sunny'];
              s.entities.push({
                id: Math.random(),
                u: 16.5,
                v: lane,
                kind: 'mystery',
                theme: themes[Math.floor(Math.random() * themes.length)],
                seed: Math.random() * 8,
              });
            } else {
              const obsKinds = ['crate', 'cone', 'puddle', 'ball'];
              const kind = obsKinds[Math.floor(Math.random() * obsKinds.length)];
              s.entities.push({
                id: Math.random(),
                u: 16.5,
                v: lane,
                kind,
                seed: Math.random() * 8,
              });
              const coinLane = ((lane + 2) % 3) - 1;
              s.entities.push({
                id: Math.random(),
                u: 16.6,
                v: coinLane,
                kind: 'coin',
                seed: Math.random() * 5,
              });
            }
          }

          const magnetRange = s.magnetTimer > 0 ? 1.85 + curRider.bonusMagnet : 0.55 + curRider.bonusMagnet;
          const remaining = [];
          for (const ent of s.entities) {
            ent.u -= du;

            if ((ent.kind === 'coin' || ent.kind === 'mystery') && ent.u > -0.3 && ent.u < 3.5) {
              const distToRider = Math.hypot(ent.u, ent.v - s.lanePos);
              if (distToRider < magnetRange && s.magnetTimer > 0) {
                ent.u += (0 - ent.u) * Math.min(1, dt * 8);
                ent.v += (s.lanePos - ent.v) * Math.min(1, dt * 8);
              }
            }

            const hitU = Math.abs(ent.u) < 0.45;
            const hitV = Math.abs(ent.v - s.lanePos) < 0.48;

            if (hitU && hitV) {
              if (ent.kind === 'coin') {
                soundEngine.playCoin();
                spawnParticles(0, s.lanePos, s.jumpZ + 0.4, ['#ffd32a', '#fff078', '#ffffff'], 6);
                callbacksRef.current.onCollectCoin(1);
                continue;
              }
              if (ent.kind === 'mystery') {
                soundEngine.playCoin();
                spawnParticles(0, s.lanePos, s.jumpZ + 0.5, ['#ff476f', '#2ed573', '#1e90ff', '#ffd32a'], 10);
                callbacksRef.current.onCollectMystery?.(ent.theme);
                continue;
              }
              if (s.jumpZ > 0.32) {
                remaining.push(ent);
                continue;
              }
              if (s.shieldTimer > 0 || s.feverTimer > 0) {
                soundEngine.playSpecial('bomb');
                spawnParticles(0, s.lanePos, 0.4, ['#2ed573', '#ffd32a', '#ffffff'], 12);
                callbacksRef.current.onBreakCrate();
                continue;
              }
              if (s.hurtTimer <= 0) {
                s.hurtTimer = 1.8;
                soundEngine.playBump();
                spawnParticles(0, s.lanePos, 0.4, ['#ff476f', '#ffd08a', '#ffffff'], 10);
                callbacksRef.current.onHitObstacle();
                continue;
              }
            }

            if (ent.u > -8.0) {
              remaining.push(ent);
            }
          }
          s.entities = remaining;

          s.props = s.props.filter((p) => {
            p.u -= du;
            return p.u > -8.5;
          });

          s.particles = s.particles.filter((pt) => {
            pt.life -= dt;
            pt.u += pt.vu * dt;
            pt.v += pt.vv * dt;
            pt.z = Math.max(0, pt.z + pt.vz * dt);
            pt.vz -= 7.5 * dt;
            return pt.life > 0;
          });

          hudTimer += dt;
          if (hudTimer >= 0.1) {
            hudTimer = 0;
            callbacksRef.current.onProgressTick({
              distanceDelta: 0,
              totalDistance: Math.floor(s.distance),
              powers: {
                nitro: s.nitroTimer > 0,
                shield: s.shieldTimer > 0,
                magnet: s.magnetTimer > 0,
                buddy: s.buddyTimer > 0,
                fever: s.feverTimer > 0,
              },
            });
          }
        }

        // === RENDER FULL-SCREEN BOTTOM-TO-TOP DIAGONAL ISOMETRIC WORLD ===
        const iso = createIsoProjector(w, h, hybridMode);
        const groundLight = curZone.groundLight || curZone.grassA || '#9be564';
        const groundDark = curZone.groundDark || curZone.grassB || '#7dd34a';
        const roadLight = curZone.roadLight || curZone.roadTop || '#fff3d6';
        const roadDark = curZone.roadDark || curZone.roadEdge || '#ffe5b0';
        const roadLine = curZone.roadLine || curZone.laneLine || '#ffd175';

        // 1. Sky Gradient (Top down to horizon)
        const skyGrad = ctx.createLinearGradient(0, 0, 0, iso.horizonY + 24);
        skyGrad.addColorStop(0, curZone.skyTop);
        skyGrad.addColorStop(1, curZone.skyBottom);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, iso.horizonY + 24);

        // Sun & Clouds
        ctx.fillStyle = 'rgba(255, 245, 175, 0.92)';
        ctx.beginPath();
        ctx.arc(w * 0.85, Math.max(26, iso.horizonY * 0.45), Math.min(w, h) * 0.068, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        const cloudOffset = (s.time * 8) % (w + 160);
        for (let c = 0; c < 3; c++) {
          const cx = ((w + 160 - cloudOffset + c * (w * 0.36)) % (w + 140)) - 70;
          const cy = Math.max(20, iso.horizonY * (0.38 + (c % 2) * 0.25));
          ctx.beginPath();
          ctx.arc(cx, cy, 16, 0, Math.PI * 2);
          ctx.arc(cx + 15, cy - 5, 20, 0, Math.PI * 2);
          ctx.arc(cx + 31, cy, 14, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft Rolling Horizon Hills blending sky into full ground
        ctx.fillStyle = groundDark;
        ctx.beginPath();
        ctx.moveTo(0, iso.horizonY + 8);
        const hillStep = Math.max(60, w / 5);
        for (let hx = 0; hx <= w + hillStep; hx += hillStep) {
          ctx.quadraticCurveTo(hx + hillStep * 0.5, iso.horizonY - 18, hx + hillStep, iso.horizonY + 4);
        }
        ctx.lineTo(w, iso.horizonY + 28);
        ctx.lineTo(0, iso.horizonY + 28);
        ctx.closePath();
        ctx.fill();

        // 2. Full Edge-to-Edge Ground Base below Horizon (no cutoff sky gaps!)
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, iso.horizonY, w, h - iso.horizonY);
        ctx.clip();

        ctx.fillStyle = groundLight;
        ctx.fillRect(0, iso.horizonY, w, h - iso.horizonY);

        const scrollMod = (s.distance / 4.5) % 2;
        const tileStep = 1.0;

        // Extended grass & road bands stretching all the way from bottom edge to horizon
        for (let i = 22; i >= -16; i--) {
          const uCenter = i - scrollMod;
          const parity = Math.abs(Math.floor(s.distance / 4.5 + i)) % 2;

          // Wide left & right grass strips covering full width
          const leftGrass = [
            iso.project(uCenter - 0.52, -18, 0),
            iso.project(uCenter - 0.52, -1.65, 0),
            iso.project(uCenter + 0.52, -1.65, 0),
            iso.project(uCenter + 0.52, -18, 0),
          ];
          drawPoly(ctx, leftGrass, parity === 0 ? groundLight : groundDark);

          const rightGrass = [
            iso.project(uCenter - 0.52, 1.65, 0),
            iso.project(uCenter - 0.52, 18, 0),
            iso.project(uCenter + 0.52, 18, 0),
            iso.project(uCenter + 0.52, 1.65, 0),
          ];
          drawPoly(ctx, rightGrass, parity === 0 ? groundDark : groundLight);

          // 3 Road Lanes
          for (let ln = -1; ln <= 1; ln++) {
            const tilePts = [
              iso.project(uCenter - 0.52 * tileStep, ln - 0.52, 0),
              iso.project(uCenter - 0.52 * tileStep, ln + 0.52, 0),
              iso.project(uCenter + 0.52 * tileStep, ln + 0.52, 0),
              iso.project(uCenter + 0.52 * tileStep, ln - 0.52, 0),
            ];
            let roadCol;
            if (s.feverTimer > 0) {
              const rainbow = ['#ffd0df', '#fff0b3', '#ccffdf', '#cceeff', '#ebd4ff'];
              roadCol = rainbow[Math.abs(Math.floor(s.distance / 4.5) + i + ln) % rainbow.length];
            } else {
              roadCol = (parity + ln + 2) % 2 === 0 ? roadLight : roadDark;
            }
            drawPoly(ctx, tilePts, roadCol, roadLine, 0.75);
          }

          // Raised Isometric Curb Bricks
          const curbCol = parity === 0 ? curZone.curbA : curZone.curbB;
          drawIsoBox(ctx, iso, uCenter, -1.68, 0, 0.48, 0.14, 0.14, curbCol, curbCol, 'rgba(0,0,0,0.18)', null);
          drawIsoBox(ctx, iso, uCenter, 1.68, 0, 0.48, 0.14, 0.14, curbCol, curbCol, 'rgba(0,0,0,0.18)', null);
        }
        ctx.restore();

        // 3. Painter's Algorithm Depth-Sorted Draw List (u - v descending)
        const drawList = [];
        for (const prop of s.props) {
          const base = iso.project(prop.u, prop.v, 0);
          if (base.y >= iso.horizonY - 4) {
            drawList.push({
              depth: prop.u - prop.v,
              draw: () => drawRoadsideProp(ctx, iso, prop),
            });
          }
        }
        for (const ent of s.entities) {
          const base = iso.project(ent.u, ent.v, 0);
          if (base.y >= iso.horizonY - 4) {
            drawList.push({
              depth: ent.u - ent.v,
              draw: () => drawTrackEntity(ctx, iso, ent, s.time),
            });
          }
        }
        drawList.push({
          depth: 0 - s.lanePos,
          draw: () => drawScooterAndRider(ctx, iso, s, curRider, curScooter, s.time),
        });
        for (const pt of s.particles) {
          drawList.push({
            depth: pt.u - pt.v - 0.05,
            draw: () => {
              const pos = iso.project(pt.u, pt.v, pt.z);
              ctx.fillStyle = pt.color;
              ctx.globalAlpha = Math.max(0, pt.life * 2);
              ctx.beginPath();
              ctx.arc(pos.x, pos.y, Math.max(2, pt.size * iso.unit), 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            },
          });
        }

        drawList.sort((a, b) => b.depth - a.depth);
        for (const item of drawList) {
          item.draw();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Touch/Click directly on road canvas to steer or swipe up to hop
  const swipeStartRef = useRef(null);
  const handleCanvasPointerDown = (e) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleCanvasPointerUp = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (start) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (dy < -28 && Math.abs(dy) > Math.abs(dx)) {
        triggerHop();
        return;
      }
      if (Math.abs(dx) > 26) {
        steerLane(dx > 0 ? 1 : -1);
        return;
      }
    }
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.35) setLaneDirect(0);
    else if (relX < 0.65) setLaneDirect(1);
    else setLaneDirect(2);
  };

  return (
    <div className={`scooter-panel ${isHybridOverlay ? 'is-hybrid-overlay' : ''}`}>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
      />

      <div className="canvas-overlay-top">
        <div className="zone-badge">
          <span>{zone.badge}</span>
          <span style={{ color: 'var(--muted)', fontWeight: 700 }}>{zone.name}</span>
        </div>

        <div className="power-pills">
          {activePowers?.fever && (
            <span className="power-pill" style={{ background: 'linear-gradient(90deg,#ff476f,#ffc312,#2ed573,#1e90ff)' }}>
              🌈 FEVER!
            </span>
          )}
          {activePowers?.nitro && (
            <span className="power-pill" style={{ background: '#ff476f' }}>
              🍓 NITRO!
            </span>
          )}
          {activePowers?.shield && (
            <span className="power-pill" style={{ background: '#2ed573' }}>
              🥦 SHIELD
            </span>
          )}
          {activePowers?.magnet && (
            <span className="power-pill" style={{ background: '#1e90ff' }}>
              🧲 MAGNET
            </span>
          )}
          {activePowers?.buddy && (
            <span className="power-pill" style={{ background: '#9b59b6' }}>
              🐼 BUDDIES x2
            </span>
          )}
        </div>
      </div>

      <div className="scooter-bottom-stack">
        <div className="canvas-controls-bottom">
          <div className="steer-cluster">
            <button
              type="button"
              className="steer-btn"
              aria-label="Steer Left"
              onClick={() => steerLane(-1)}
            >
              ◀
            </button>
            <button
              type="button"
              className="steer-btn"
              aria-label="Steer Right"
              onClick={() => steerLane(1)}
            >
              ▶
            </button>
          </div>

          <button type="button" className="hop-btn" onClick={triggerHop}>
            ⬆️ HOP!
          </button>
        </div>

        {overlayContent}
      </div>
    </div>
  );
}
