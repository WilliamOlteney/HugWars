# 🧸 Toy Wars — Collectible Arbitrage

A web-based, turn-based strategy game built with **React + Vite**. It's a
re-themed homage to the classic *Drug Wars*: instead of contraband, you flip
**collectible toys** — Beanie Babies, Funko Pops, vintage Barbies, trading
cards, model trains and more — across markets, buying low and selling high.

## The premise

Uncle Sal fronted you **$2,000** and saddled you with a **$5,500 loan at 10%
daily interest**. You have **30 days** to travel between six markets, ride the
booms and busts of the collectibles trade, and pay him back. Whatever net worth
you have left at the end is your score.

## Gameplay

- **Buy & sell** toys whose prices fluctuate each day at each market.
- **Price spikes & crashes** — a toy can go viral and 5× overnight, or get
  flooded with counterfeits and crater.
- **Travel** between markets (Flea Market, Comic Convention, Online Auction,
  Toy Fair, Garage Sales, Collectors Expo). Each trip costs one day.
- **Random events** on the road: customs seizures, muggings, lucky storage-unit
  finds, and windfalls.
- **Bank** your cash to earn interest and keep it safe, and **pay down your
  loan** before the interest buries you.
- **Display-case capacity** limits how much you can carry — upgrade it when the
  chance appears.

## Running locally

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build
npm run preview  # preview the production build
npm test         # run the game-logic unit tests (Vitest)
```

Then open the printed local URL (default http://localhost:5173).

## Project structure

```
src/
  main.jsx           # React entry point
  App.jsx            # UI: header, market, travel, bank, log, screens
  styles.css         # Retro-terminal-meets-modern styling
  game/
    data.js          # Static config: items, locations, tuning constants
    logic.js         # Pure game engine (buy/sell/travel/events/scoring)
    logic.test.js    # Unit tests for the engine
```

The game engine in `src/game/logic.js` is pure (no React) and never mutates
state, which keeps it easy to reason about and unit test.

---

*A parody homage to a classic. All flips, no felonies.*
