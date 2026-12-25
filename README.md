# Emberfall Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jliang460-hue/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jliang460-hue/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

<sub>Entered on [make.fun](https://make.fun/?ref=13kmnvnd&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>

An open world adventure in one valley. Cross Emberfall Vale on foot or by
horse-cart, follow the roads between eight landmarks — Lantern Harbor,
Ember Village, the Old Windmill, Thornwatch Keep, Mirror Lake, the Sun
Shrine, Veil Falls and the Crystal Cave — help the villagers, gather ember
crystals, fight shadow wolves, and carry the lantern north to wake the vale.

## Play

Serve the `game/` folder with any static server and open `index.html`:

    node serve.ts        # then open http://localhost:8080

No build step, no network requests, no dependencies: plain canvas and
JavaScript modules.

## Controls

- WASD / arrows — walk (Shift to run)
- E — talk to villagers, ride or leave the horse-cart
- Space / click — swing your sword
- M — full map · H — help

## Layout

- `game/index.html` — the page
- `game/src/world.js` — terrain, roads, landmarks, quests
- `game/src/render.js` — painting the world, HUD and maps
- `game/src/main.js` — game loop, movement, combat, quest logic
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)
- `screenshots/` — real renders of the game

MIT licensed.
