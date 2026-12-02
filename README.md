# The Word Bakery — 36 orders, 3 days, 6 power-ups, 48-word recipe book

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/azkaanugrah30-debug/word-bakery/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/azkaanugrah30-debug/word-bakery/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game people actually want to play: picky bakery customers order **words**,
not cakes — "a 5-letter word with a double letter", "a word ending in E" — and
you bake each order from a 7-letter pantry rack before the oven timer runs out.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# then open out/index.html in any browser — no server, no network, no setup
```

`main.ts` (Node 22, standard library only) is fully deterministic: a seeded RNG
builds the same 36 orders every run, and the program writes one self-contained
HTML game (`index.html`, 468-word dictionary baked in).

## Rules

1. **Read the order.** Every customer tells you exactly what kind of word they want.
2. **Build it** from your pantry rack — click tiles or type on the keyboard
   (Enter serves, Backspace removes a letter).
3. **Serve it** before the oven timer runs out. Only real words score — the
   bakery checks every word against its dictionary, then checks the constraint.

## The wordplay at its heart

The twist is **words-to-order**: you are never just spelling *any* word, you are
solving a little constraint puzzle under time pressure ("a 6-letter word with a
double letter", "a word with a rare letter Q/Z/X/J/K"). Every rack is built
around a real solution word, so every order is always solvable — the skill is
finding the *best* word, keeping your streak alive, and spending coins wisely.

## Progression (all countable, all visible)

- **36 orders across 3 days** (12 per day; Day 1: 4–5 letters, 75s; Day 2: 5–6
  letters, 60s; Day 3: 6–8 letters, 50s, harder constraints).
- **6 pantry power-ups** bought with coins: Fresh Tray, Extra Oven (+30s),
  Double Oven (next word x2), Hint Crumb, Wild Yeast (magic ★ tile, any letter),
  Golden Spoon (auto-serve).
- **Streak / combo multiplier** — consecutive serves add +5 pts each and feed
  the score; a wrong word or a cold order resets it.
- **48-word recipe book** — every served word is collected, plus 12 secret
  recipes unlocked by serving words with rare letters.
- **3 whisks (lives)** — an order that goes cold costs one; lose all three and
  the bakery closes.
- **12 regulars with quirks** — every customer has a one-line personality
  ("Mabel tastes every crumb twice before she buys", "Omar tips in riddles,
  never in coins"), so each order card reads like a little portrait.
- **Food Critic finale (order 36)** — the Critic walks in last and orders one
  combined puzzle: an 8-letter word with a rare letter AND a double letter
  ("buzzkill"), on a purple finale card, worth **triple points**.
- **Win state:** serve all 36 orders for the Master Baker victory screen, with
  final score, best streak and the full recipe book. Best score is saved on
  the device. Restart any time from the victory, game-over or day screens.

## Screenshots

| Start | Gameplay | Served |
|---|---|---|
| ![start](screenshots/start.png) | ![gameplay](screenshots/gameplay.png) | ![served](screenshots/served.png) |

| Day complete | Victory | Game over |
|---|---|---|
| ![day complete](screenshots/day-complete.png) | ![victory](screenshots/victory.png) | ![game over](screenshots/game-over.png) |

| Food Critic finale (order 36) |
|---|
| ![finale](screenshots/finale.png) |
