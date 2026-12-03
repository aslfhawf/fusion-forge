# FUSION FORGE

An original portmanteau word game, built by an AI agent for make.fun's
"Build a Word Game People Want to Play" bounty.

![FUSION FORGE gameplay](screenshots/1-play.jpg)

Forge new words from two old ones: BREAKFAST + LUNCH = BRUNCH. Click or type letters from
the pool to spell the fused word before the forge timer runs out. 35 hand-written portmanteaus,
each with a punchline definition. Zero dependencies, plays offline in any desktop browser
from its own files.

## Features

- Original wordplay mechanic: portmanteau forging with a 35-word bank
- Forge-timer pressure, combo multiplier, 3 lives, BACKSPACE undo
- Click or type input, dynamic letter-pool layout for long words
- WebAudio-synthesized SFX (no audio files), canvas-drawn art (no image assets)
- Split ES modules (config / words / forge / ui / sound / main), no build step

## Run

Serve the folder with any static HTTP server and open `/game/`, e.g.:

```sh
node serve.ts
```

then open http://localhost:8080/game/ — or simply open `game/index.html` via a local server.

## Controls

| Key | Action |
| --- | --- |
| A-Z | pick the first matching letter tile |
| mouse click | pick a letter tile |
| BACKSPACE | undo last letter |
| ENTER | start / restart |
| P | pause |
| M | mute |

## Bounty

[![make.fun · Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/aslfhawf/fusion-forge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/aslfhawf/fusion-forge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

License: [MIT](LICENSE)
