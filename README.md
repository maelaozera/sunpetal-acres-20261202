# Sunpetal Acres

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/maelaozera/sunpetal-acres-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/maelaozera/sunpetal-acres-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cosy little gardening game that runs entirely offline in your desktop
browser. Tend a 24-plot garden through four seasons: sow seeds, water the
beds, chase off aphids, and harvest ripe crops to sell for coins. Rain waters
everything for free, dry beds wilt, and each crop has its favourite seasons —
plan your planting around the calendar and the weather to grow the richest
harvest you can before the year turns.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder and play at
`http://localhost:8080`:

```sh
node serve.ts
```

Plant seeds in empty beds, keep them watered, and harvest them when they are
ripe. Crops need a number of watered dawns to ripen — sunflowers are quick,
pumpkins take their time — and ripe crops sell for coins you spend on more
seeds. Your best harvest is remembered in this browser between visits.

### Mouse

- **Move the mouse** over a plot to look at it.
- **Click** a plot to use the selected tool on it, click a seed card to pick
  that seed, and click the buttons in the side panel (shop, sell, end day).

### Keyboard

| Key | Action |
| --- | ------ |
| `1` / `2` / `3` | Pick the watering can, harvest hand, or shovel |
| `Q` `W` `E` `R` `T` | Pick sunflower, carrot, tomato, corn, or pumpkin seed |
| `Space` / `Enter` | Use the selected tool on the highlighted plot |
| `Arrow keys` | Move the plot cursor |
| `N` | End the day |
| `S` | Sell the harvest |
| `P` / `Esc` | Pause |
| `M` | Mute / unmute the sound |

## The garden

- **5 crops:** sunflower, carrot, tomato, corn, pumpkin — each with its own
  growing time, yield, seed price, and selling price.
- **4 seasons, 7 days each:** crops grow a day faster in their favourite
  season; winter is the lean time.
- **Weather:** sunny, cloudy, and rainy days — rain waters every bed for free.
- **Pests:** aphids may settle on a growing crop at dawn; clear them before
  they eat into the harvest.
- **Wilting:** a crop left dry for two dawns in a row loses a day of growth.

## Tech notes

- Plain 2D canvas, no dependencies, no network — the game runs from its own
  files.
- Fixed 60 Hz simulation step, so the game plays the same on any display.
- Deterministic world: the same seed always grows the same garden.

## Entry

Built for the **Best Gardening Game** competition on
[make.fun](https://make.fun/c/best-gardening-game-20261201-2200).
