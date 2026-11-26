import React from 'react';

function KawaiiFace({ cx = 32, cy = 36, eyeSpread = 7, dark = '#2b2240', blush = '#ff7aa8' }) {
  return (
    <g>
      <circle cx={cx - eyeSpread} cy={cy} r="2.6" fill={dark} />
      <circle cx={cx + eyeSpread} cy={cy} r="2.6" fill={dark} />
      <circle cx={cx - eyeSpread - 0.8} cy={cy - 0.8} r="0.9" fill="#ffffff" />
      <circle cx={cx + eyeSpread - 0.8} cy={cy - 0.8} r="0.9" fill="#ffffff" />
      <ellipse cx={cx - eyeSpread - 2.6} cy={cy + 3.1} rx="2.4" ry="1.4" fill={blush} opacity="0.7" />
      <ellipse cx={cx + eyeSpread + 2.6} cy={cy + 3.1} rx="2.4" ry="1.4" fill={blush} opacity="0.7" />
      <path
        d={`M ${cx - 3.2} ${cy + 3.5} Q ${cx} ${cy + 6.8} ${cx + 3.2} ${cy + 3.5}`}
        fill="none"
        stroke={dark}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}

function renderVariantArt(variant) {
  switch (variant) {
    case 'strawberry':
      return (
        <g>
          <path d="M22 18 C16 14 22 10 27 15 C30 8 34 8 37 15 C42 10 48 14 42 18 Z" fill="#2ed573" stroke="#186e3b" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M17 26 C17 17 47 17 47 26 C47 41 37 53 32 54 C27 53 17 41 17 26 Z" fill="#ff3b6b" stroke="#8c1134" strokeWidth="2.4" />
          <ellipse cx="24" cy="24" rx="4" ry="2.2" transform="rotate(-25 24 24)" fill="#ff8fab" opacity="0.75" />
          <circle cx="22" cy="31" r="1.2" fill="#ffeaa7" />
          <circle cx="42" cy="31" r="1.2" fill="#ffeaa7" />
          <circle cx="32" cy="46" r="1.2" fill="#ffeaa7" />
          <circle cx="24" cy="42" r="1.2" fill="#ffeaa7" />
          <circle cx="40" cy="42" r="1.2" fill="#ffeaa7" />
          <KawaiiFace cx={32} cy={33} eyeSpread={6} />
        </g>
      );

    case 'watermelon':
      return (
        <g>
          <path d="M12 24 Q32 58 52 24 Z" fill="#2ed573" stroke="#146c37" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M16 24 Q32 51 48 24 Z" fill="#e9ffdb" />
          <path d="M19 24 Q32 47 45 24 Z" fill="#ff476f" />
          <circle cx="25" cy="29" r="1.3" fill="#2b2240" />
          <circle cx="39" cy="29" r="1.3" fill="#2b2240" />
          <KawaiiFace cx={32} cy={32} eyeSpread={5.2} />
        </g>
      );

    case 'cherry':
      return (
        <g>
          <path d="M23 32 Q28 16 36 12 Q38 22 41 32" fill="none" stroke="#288c48" strokeWidth="3" strokeLinecap="round" />
          <path d="M35 12 Q45 9 46 16 Q38 19 35 12 Z" fill="#2ed573" stroke="#186e3b" strokeWidth="2" />
          <circle cx="23" cy="40" r="11" fill="#ff2e63" stroke="#8c1134" strokeWidth="2.4" />
          <circle cx="41" cy="40" r="11" fill="#ff477e" stroke="#8c1134" strokeWidth="2.4" />
          <circle cx="19" cy="35" r="2.6" fill="#ff9ebb" opacity="0.7" />
          <circle cx="37" cy="35" r="2.6" fill="#ff9ebb" opacity="0.7" />
          <KawaiiFace cx={23} cy={40} eyeSpread={3.5} />
          <KawaiiFace cx={41} cy={40} eyeSpread={3.5} />
        </g>
      );

    case 'apple':
      return (
        <g>
          <path d="M32 18 L34 11" stroke="#6f4e37" strokeWidth="3" strokeLinecap="round" />
          <path d="M33 14 Q44 10 44 18 Q36 21 33 14 Z" fill="#2ed573" stroke="#146c37" strokeWidth="2" />
          <path d="M32 21 C22 16 14 23 15 35 C16 48 25 53 32 50 C39 53 48 48 49 35 C50 23 42 16 32 21 Z" fill="#ff4757" stroke="#8f1826" strokeWidth="2.4" />
          <ellipse cx="22" cy="27" rx="3.4" ry="2" transform="rotate(-30 22 27)" fill="#ff9ea8" opacity="0.8" />
          <KawaiiFace cx={32} cy={35} eyeSpread={6.5} />
        </g>
      );

    case 'banana':
      return (
        <g>
          <path d="M18 44 C24 54 46 48 49 22 C50 15 45 11 42 14 C40 24 31 37 17 37 C13 37 14 41 18 44 Z" fill="#ffe14d" stroke="#a67500" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M44 13 L47 10" stroke="#7d5200" strokeWidth="3" strokeLinecap="round" />
          <KawaiiFace cx={35} cy={34} eyeSpread={5.2} />
        </g>
      );

    case 'broccoli':
      return (
        <g>
          <path d="M26 36 L24 52 Q32 55 40 52 L38 36 Z" fill="#7bed9f" stroke="#1b7a3e" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="22" cy="28" r="10" fill="#2ed573" stroke="#166e36" strokeWidth="2.3" />
          <circle cx="42" cy="28" r="10" fill="#2ed573" stroke="#166e36" strokeWidth="2.3" />
          <circle cx="32" cy="20" r="11" fill="#4ce388" stroke="#166e36" strokeWidth="2.3" />
          <circle cx="32" cy="30" r="11" fill="#35da78" />
          <KawaiiFace cx={32} cy={29} eyeSpread={6.5} />
        </g>
      );

    case 'carrot':
      return (
        <g>
          <path d="M26 19 C20 10 28 8 32 16 C35 7 43 10 38 19" fill="none" stroke="#1b9e49" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M21 22 Q32 17 43 22 L35 53 Q32 56 29 53 Z" fill="#ff8f3a" stroke="#a84900" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="25" y1="28" x2="31" y2="28" stroke="#cc6210" strokeWidth="2" strokeLinecap="round" />
          <line x1="34" y1="43" x2="38" y2="43" stroke="#cc6210" strokeWidth="2" strokeLinecap="round" />
          <KawaiiFace cx={32} cy={34} eyeSpread={5.5} />
        </g>
      );

    case 'peapod':
      return (
        <g>
          <path d="M12 36 Q32 54 52 24 Q32 22 12 36 Z" fill="#26b85c" stroke="#126330" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="22" cy="36" r="6" fill="#a2f582" stroke="#126330" strokeWidth="2" />
          <circle cx="32" cy="33" r="6.2" fill="#a2f582" stroke="#126330" strokeWidth="2" />
          <circle cx="42" cy="29" r="5.6" fill="#a2f582" stroke="#126330" strokeWidth="2" />
          <KawaiiFace cx={32} cy={33} eyeSpread={3.2} />
        </g>
      );

    case 'pumpkin':
      return (
        <g>
          <path d="M31 19 L33 11" stroke="#1c8040" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="22" cy="36" rx="10" ry="14" fill="#ff7f2a" stroke="#994200" strokeWidth="2.2" />
          <ellipse cx="42" cy="36" rx="10" ry="14" fill="#ff7f2a" stroke="#994200" strokeWidth="2.2" />
          <ellipse cx="32" cy="36" rx="11" ry="15" fill="#ffa042" stroke="#994200" strokeWidth="2.3" />
          <KawaiiFace cx={32} cy={36} eyeSpread={6} />
        </g>
      );

    case 'corn':
      return (
        <g>
          <rect x="23" y="13" width="18" height="32" rx="9" fill="#ffd93b" stroke="#9e7400" strokeWidth="2.3" />
          <path d="M16 28 Q21 48 32 52 Q29 36 22 25 Z" fill="#2ed573" stroke="#146c37" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M48 28 Q43 48 32 52 Q35 36 42 25 Z" fill="#2ed573" stroke="#146c37" strokeWidth="2.2" strokeLinejoin="round" />
          <KawaiiFace cx={32} cy={27} eyeSpread={5} />
        </g>
      );

    case 'rocket':
      return (
        <g>
          <path d="M21 36 L13 46 L23 44 Z" fill="#ff476f" stroke="#223059" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M43 36 L51 46 L41 44 Z" fill="#ff476f" stroke="#223059" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M26 46 Q32 56 38 46 Z" fill="#ffc312" stroke="#c96500" strokeWidth="2" />
          <path d="M32 10 C42 18 44 33 40 45 L24 45 C20 33 22 18 32 10 Z" fill="#ffffff" stroke="#1e3c72" strokeWidth="2.4" />
          <path d="M26 20 Q32 11 38 20 Z" fill="#ff476f" />
          <circle cx="32" cy="30" r="6" fill="#4ec3ff" stroke="#1e3c72" strokeWidth="2.2" />
          <KawaiiFace cx={32} cy={39} eyeSpread={4.2} />
        </g>
      );

    case 'brick':
      return (
        <g>
          <rect x="18" y="15" width="10" height="7" rx="2" fill="#ffe14d" stroke="#1b427a" strokeWidth="2.2" />
          <rect x="36" y="15" width="10" height="7" rx="2" fill="#ffe14d" stroke="#1b427a" strokeWidth="2.2" />
          <rect x="13" y="21" width="38" height="29" rx="6" fill="#fff5b8" stroke="#1b427a" strokeWidth="2.4" />
          <rect x="15" y="23" width="34" height="25" rx="4" fill="#ffe14d" />
          <KawaiiFace cx={32} cy={35} eyeSpread={6.5} />
        </g>
      );

    case 'train':
      return (
        <g>
          <rect x="18" y="13" width="8" height="10" rx="2" fill="#ff5b7f" stroke="#1b3a6b" strokeWidth="2.2" />
          <rect x="14" y="22" width="36" height="21" rx="5" fill="#fff1a8" stroke="#1b3a6b" strokeWidth="2.4" />
          <rect x="32" y="15" width="16" height="14" rx="3" fill="#ff5b7f" stroke="#1b3a6b" strokeWidth="2.2" />
          <circle cx="22" cy="46" r="5.5" fill="#2c2940" stroke="#ffffff" strokeWidth="2" />
          <circle cx="42" cy="46" r="5.5" fill="#2c2940" stroke="#ffffff" strokeWidth="2" />
          <KawaiiFace cx={24} cy={32} eyeSpread={4.2} />
        </g>
      );

    case 'pinwheel':
      return (
        <g>
          <line x1="32" y1="30" x2="32" y2="54" stroke="#f5e6ca" strokeWidth="4" strokeLinecap="round" />
          <path d="M32 30 L20 14 L34 14 Z" fill="#ff476f" stroke="#1e3c72" strokeWidth="2" />
          <path d="M32 30 L48 18 L48 32 Z" fill="#ffd952" stroke="#1e3c72" strokeWidth="2" />
          <path d="M32 30 L44 46 L30 46 Z" fill="#2ed573" stroke="#1e3c72" strokeWidth="2" />
          <path d="M32 30 L16 42 L16 28 Z" fill="#ffffff" stroke="#1e3c72" strokeWidth="2" />
          <circle cx="32" cy="30" r="5" fill="#ff8f3a" stroke="#1e3c72" strokeWidth="2" />
        </g>
      );

    case 'duck':
      return (
        <g>
          <path d="M16 38 C16 27 26 24 35 28 C44 28 49 33 48 41 C47 48 39 51 29 51 C19 51 16 46 16 38 Z" fill="#fff37a" stroke="#8f5d00" strokeWidth="2.3" />
          <circle cx="27" cy="23" r="10.5" fill="#fff37a" stroke="#8f5d00" strokeWidth="2.3" />
          <path d="M13 24 L20 22 L20 27 L13 26 Z" fill="#ff7f2a" stroke="#8f5d00" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="25" cy="21" r="2.2" fill="#2b2240" />
          <circle cx="24.2" cy="20.2" r="0.8" fill="#ffffff" />
          <path d="M29 37 Q37 33 41 39 Q35 44 29 37 Z" fill="#ffe14d" stroke="#8f5d00" strokeWidth="1.8" />
        </g>
      );

    case 'panda':
      return (
        <g>
          <circle cx="19" cy="20" r="7" fill="#2c2940" />
          <circle cx="45" cy="20" r="7" fill="#2c2940" />
          <circle cx="32" cy="35" r="17" fill="#ffffff" stroke="#2c2940" strokeWidth="2.4" />
          <ellipse cx="24" cy="33" rx="4.5" ry="5.5" transform="rotate(-15 24 33)" fill="#2c2940" />
          <ellipse cx="40" cy="33" rx="4.5" ry="5.5" transform="rotate(15 40 33)" fill="#2c2940" />
          <circle cx="24.5" cy="32" r="1.8" fill="#ffffff" />
          <circle cx="39.5" cy="32" r="1.8" fill="#ffffff" />
          <ellipse cx="32" cy="38" rx="3" ry="2" fill="#2c2940" />
          <ellipse cx="20" cy="40" rx="3" ry="1.8" fill="#ff8fab" opacity="0.8" />
          <ellipse cx="44" cy="40" rx="3" ry="1.8" fill="#ff8fab" opacity="0.8" />
          <path d="M28 42 Q32 45 36 42" fill="none" stroke="#2c2940" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'bunny':
      return (
        <g>
          <ellipse cx="23" cy="18" rx="4.8" ry="11" transform="rotate(-8 23 18)" fill="#ffffff" stroke="#632696" strokeWidth="2.2" />
          <ellipse cx="41" cy="18" rx="4.8" ry="11" transform="rotate(8 41 18)" fill="#ffffff" stroke="#632696" strokeWidth="2.2" />
          <ellipse cx="23" cy="19" rx="2.2" ry="6.5" transform="rotate(-8 23 19)" fill="#ff9ebb" />
          <ellipse cx="41" cy="19" rx="2.2" ry="6.5" transform="rotate(8 41 19)" fill="#ff9ebb" />
          <circle cx="32" cy="38" r="15" fill="#ffffff" stroke="#632696" strokeWidth="2.4" />
          <KawaiiFace cx={32} cy={38} eyeSpread={6} />
          <polygon points="30,39 34,39 32,41.5" fill="#ff6b9d" />
        </g>
      );

    case 'frog':
      return (
        <g>
          <circle cx="21" cy="23" r="7" fill="#7bed9f" stroke="#2a1659" strokeWidth="2.3" />
          <circle cx="43" cy="23" r="7" fill="#7bed9f" stroke="#2a1659" strokeWidth="2.3" />
          <ellipse cx="32" cy="38" rx="17" ry="13" fill="#7bed9f" stroke="#2a1659" strokeWidth="2.4" />
          <circle cx="21" cy="23" r="3.4" fill="#ffffff" />
          <circle cx="43" cy="23" r="3.4" fill="#ffffff" />
          <circle cx="21" cy="23" r="1.9" fill="#2b2240" />
          <circle cx="43" cy="23" r="1.9" fill="#2b2240" />
          <ellipse cx="21" cy="39" rx="3.2" ry="2" fill="#ff8fab" opacity="0.8" />
          <ellipse cx="43" cy="39" rx="3.2" ry="2" fill="#ff8fab" opacity="0.8" />
          <path d="M25 38 Q32 45 39 38" fill="none" stroke="#2b2240" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'fox':
      return (
        <g>
          <polygon points="15,14 27,22 16,32" fill="#ff8f3a" stroke="#5a1e85" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="49,14 37,22 48,32" fill="#ff8f3a" stroke="#5a1e85" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="32" cy="36" rx="17" ry="14" fill="#ff8f3a" stroke="#5a1e85" strokeWidth="2.4" />
          <path d="M16 37 Q24 49 32 49 Q40 49 48 37 Q40 38 32 44 Q24 38 16 37 Z" fill="#fff6eb" />
          <KawaiiFace cx={32} cy={35} eyeSpread={6.5} />
          <circle cx="32" cy="40" r="2.2" fill="#2b2240" />
        </g>
      );

    case 'chick':
    default:
      return (
        <g>
          <path d="M29 14 Q32 8 36 14 Q40 10 38 17" fill="none" stroke="#b56700" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="36" r="16" fill="#fff37a" stroke="#995b00" strokeWidth="2.4" />
          <ellipse cx="16" cy="38" rx="4" ry="6" transform="rotate(15 16 38)" fill="#ffe047" stroke="#995b00" strokeWidth="2" />
          <ellipse cx="48" cy="38" rx="4" ry="6" transform="rotate(-15 48 38)" fill="#ffe047" stroke="#995b00" strokeWidth="2" />
          <KawaiiFace cx={32} cy={34} eyeSpread={6} />
          <polygon points="29,37 35,37 32,42" fill="#ff7f2a" stroke="#994200" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      );
  }
}

export default function BlockIcon({ variant, special }) {
  if (special === 'rainbow') {
    return (
      <svg viewBox="0 0 64 64" width="84%" height="84%" aria-hidden="true">
        <defs>
          <linearGradient id="rbow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff476f" />
            <stop offset="28%" stopColor="#ffc312" />
            <stop offset="56%" stopColor="#2ed573" />
            <stop offset="82%" stopColor="#1e90ff" />
            <stop offset="100%" stopColor="#9b59b6" />
          </linearGradient>
        </defs>
        <polygon
          points="32,6 39,22 57,24 43,36 47,54 32,45 17,54 21,36 7,24 25,22"
          fill="url(#rbow)"
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="32" r="8" fill="#ffffff" opacity="0.92" />
        <KawaiiFace cx={32} cy={31} eyeSpread={3.2} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" width="82%" height="82%" aria-hidden="true">
      {renderVariantArt(variant)}
      {special === 'row' && (
        <g>
          <rect x="6" y="47" width="52" height="11" rx="5.5" fill="rgba(255,255,255,0.92)" stroke="#2b2240" strokeWidth="2" />
          <path d="M12 52.5 L20 49 L20 56 Z M52 52.5 L44 49 L44 56 Z" fill="#ff476f" />
          <line x1="22" y1="52.5" x2="42" y2="52.5" stroke="#2b2240" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {special === 'col' && (
        <g>
          <rect x="47" y="6" width="11" height="52" rx="5.5" fill="rgba(255,255,255,0.92)" stroke="#2b2240" strokeWidth="2" />
          <path d="M52.5 12 L49 20 L56 20 Z M52.5 52 L49 44 L56 44 Z" fill="#1e90ff" />
          <line x1="52.5" y1="22" x2="52.5" y2="42" stroke="#2b2240" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {special === 'bomb' && (
        <g>
          <circle cx="49" cy="15" r="10" fill="#2b2240" stroke="#ffffff" strokeWidth="2.4" />
          <polygon points="49,8 51,13 56,15 51,17 49,22 47,17 42,15 47,13" fill="#ffd952" />
        </g>
      )}
    </svg>
  );
}
