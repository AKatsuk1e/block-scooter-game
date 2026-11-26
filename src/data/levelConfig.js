// Level scaling configuration & algorithms for all games
export const GAME_LEVELS = {
  carrom: {
    maxLevel: 10,
    getConfig: (level = 1) => {
      const lvl = Math.min(Math.max(1, level), 10);
      return {
        level: lvl,
        name: `Tier ${lvl} Dino Arena`,
        aiAccuracy: Math.min(0.92, 0.45 + lvl * 0.05), // AI shot precision
        aiPower: Math.min(1.2, 0.6 + lvl * 0.06),
        friction: Math.max(0.972, 0.985 - lvl * 0.0013), // faster board at higher levels
        coinTarget: Math.min(9, 4 + Math.floor(lvl / 2)),
        rewardCoins: 30 + lvl * 15,
        speedMultiplier: 1 + (lvl - 1) * 0.08,
      };
    },
  },
  snake: {
    maxLevel: 10,
    getConfig: (level = 1) => {
      const lvl = Math.min(Math.max(1, level), 10);
      return {
        level: lvl,
        name: `Safari Trail Lv.${lvl}`,
        aiSpeedMs: Math.max(250, 600 - lvl * 35),
        snakeCount: Math.min(8, 4 + Math.floor(lvl / 2)),
        ladderCount: Math.max(4, 7 - Math.floor(lvl / 3)),
        diceMax: lvl >= 5 ? 8 : 6,
        rewardCoins: 25 + lvl * 12,
        obstacleHazards: lvl >= 4, // jungle quicksand or penalty tiles
      };
    },
  },
  scooter: {
    maxLevel: 10,
    getConfig: (level = 1) => {
      const lvl = Math.min(Math.max(1, level), 10);
      return {
        level: lvl,
        speedBoost: 1 + (lvl - 1) * 0.07,
        obstacleDensity: 1 + (lvl - 1) * 0.1,
        rewardCoins: 20 + lvl * 10,
      };
    },
  },
  puzzle: {
    maxLevel: 10,
    getConfig: (level = 1) => {
      const lvl = Math.min(Math.max(1, level), 10);
      return {
        level: lvl,
        targetPops: 25 + lvl * 8,
        movesLimit: Math.max(16, 30 - lvl),
        rewardCoins: 25 + lvl * 12,
      };
    },
  },
};
