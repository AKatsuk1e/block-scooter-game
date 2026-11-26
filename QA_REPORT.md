# Arcade QA Report

**Date:** 2026-11-26  
**Project:** Scooter Block Pop! — Fruits, Veggies, Toys & Animals  
**Test target:** Vite app at `http://localhost:5173/`; desktop Chromium and mobile emulation at 392 CSS px wide.

## Result

All six game routes and the lobby loaded in the final route smoke test. Representative gameplay controls were exercised on desktop and mobile. No horizontal overflow was measured at the mobile width. The final clean reload had no console errors and no failed network requests. The production build passed.

## Gameplay coverage

| Game | Desktop evidence | Mobile evidence |
| --- | --- | --- |
| Dino Carrom | Shot simulation and opponent response were observed; Reset returned the scores to zero. | Board canvas fit within the viewport and the mobile Strike Center control was tapped. That sample did not pocket a coin; touch drag/aim was not exhaustively calibrated. |
| Animal Snakes & Ladders | Dice movement, token animation, and the opponent's turn were observed. | A dice tap moved P1 from square 1 to square 2 and handed play to P2. |
| Doraemon Cricket | Timed batting produced runs; pause/resume and reset were exercised. | Bowl followed by a timed bat tap produced a FOUR and updated the target/ball HUD. |
| Scooter Hop | Steering and hopping changed score/distance; pausing froze distance. | On-screen steer and hop controls changed runner progress and score. |
| Block Pop | A valid swap resolved and showed a power-effect callout. | A valid mobile swap updated the score HUD. |
| Hybrid Duo | Hybrid route, puzzle match, scooter controls, combo callout, and stage outcome were observed. | Touch steer/hop and a block match updated score/fever; stage-clear and game-over/restart/menu states were observed. |

## Navigation and responsive checks

- Final direct-route smoke test passed for `#carrom`, `#snake`, `#cricket`, `#scooter`, `#puzzle`, and `#hybrid`; each mounted its expected game view.
- The restored Hybrid card launched the game and is discoverable by the lobby search. Searching “hybrid” returned one card; the Action filter returned Scooter Hop and Hybrid Duo.
- Garage and stage selector opened and closed. The Garage inventory and all seven stage choices were visible.
- At a 392 px mobile viewport, `documentElement.scrollWidth` remained 392 px on the tested lobby/game views. Tall boards and the lobby require vertical scrolling, as expected.
- The preview exposed an unmatched closing brace in `src/data/gameData.js` that caused Vite import-analysis errors. It was removed; after a clean reload, the lobby and route smoke test had no console errors or failed requests.

## Repairs included

- Added missing sound-engine methods used during gameplay to avoid runtime failures.
- Repaired Carrom scoring/reset and AI timer cleanup; stabilized level configuration, win checks, and keyboard controls.
- Made Snake turn animation pause-aware and cancelled stale work on restart/unmount.
- Made Cricket pitch timing pause-aware, cancelled stale animation on reset/unmount, and stopped the innings when its target is reached.
- Added puzzle-resolution cancellation guards for reset/unmount.
- Removed an extra Scooter animation-loop kickoff and ignored steer/hop input while paused.
- Restored the Hybrid lobby card/catalog entry and added `hybrid` to the app's accepted hash routes. Without the route entry, Hybrid navigations fell back to the lobby.
- Restored the Cricket lobby card/catalog metadata and removed the stray `gameData.js` brace that blocked Vite's dev server.

## Build and caveats

`pnpm run build` **passed** (Vite 6.4.6; 42 modules transformed). Output: JS 328.67 kB (101.39 kB gzip), CSS 25.26 kB (6.24 kB gzip).

This was a representative interactive QA pass, not an exhaustive balancing or long-duration soak test. Mobile checks used browser emulation rather than a physical-device matrix. Testing changed the browser's persisted game save (coins, records, and cleared-stage flags); that data was left intact.
