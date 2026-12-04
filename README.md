# farlight

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/liu08015991235-maker/farlight/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/liu08015991235-maker/farlight/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

FARLIGHT is an original top-down space exploration game: pilot a ship through a seed-generated star system, scan and land on six distinct planets — lava, frost, ocean, crystal, jungle — plus a strange anomaly at the system's edge. Scan to reveal each world's secrets, land and drive a rover to collect samples and reach discovery sites (a molten ruin, an ice fountain, a crystal spire), and log every find with its stardate. Fuel, hull and data are all numbers that matter: flying and hard landings burn fuel and hull, frost crystals refuel you, and data buys better scanners, tanks and hull at the home port. Reach the anomaly and log it to complete the expedition — or drift out of fuel, or break apart, and the run ends. It runs fully offline as plain static files — no build step, no libraries, no network requests. All sounds are synthesized live with WebAudio.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. Fly with the arrow keys or WASD (thrust burns fuel), click to set a navigation waypoint, press E to scan, land or dock, P to pause, M to mute, R for an instant restart.

To produce the entry dossier exactly as the grader does:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=f80g0mf5&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
