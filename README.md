# 🧸 HugWars: Grand Collection

An open-ended, web-based collectible-toy trading sim built with **React + Vite**.
It started life as a *Drug Wars*-style buy-low/sell-high game and grew into
something of its own: a game about the *culture* of collecting — condition,
authenticity, rarity, hype, and the thrill of the hunt.

You crisscross the United States hunting deals, judging every item's condition
and authenticity, grading and restoring your finds, riding hype cycles, and
winning auctions — all to assemble **The Grand Collection**: one of every
legendary grail toy, in the condition it deserves.

## The goal

There's no debt clock. The game is open-ended, and you win by **enshrining all
8 grail toys** in the Grand Collection, each meeting its required condition
(and, for some, a minimum grade). Retire any time to tally your net worth and
rank.

## Systems

- **🛒 A living market of individual items.** Every listing is a distinct object
  with its own condition, rarity, and asking price. A "guide value" tells you
  the fair price so you can spot a `STEAL` — or an `OVERPRICED` dud.
- **💎 Condition & grading.** Items range from *Poor* to *Sealed*, each a big
  value multiplier. Send pristine finds to a grading service (they come back
  after a couple of days with a 1–10 grade that can multiply value up to 5×).
- **🕵️ Fakes & authentication.** Some listings are counterfeit and priced to
  tempt. Pay to authenticate before buying, or get burned when you try to sell,
  grade, or enshrine a fake.
- **🔧 Restoration.** Buy rough items cheap and restore them up a condition tier.
- **🔨 Auctions.** Grails and rares go under the hammer — bid above the hidden
  rival max to win, but don't overpay.
- **🤝 Haggling.** Make an offer on any listing; lowball too hard and the seller
  walks.
- **📡 Hype cycles.** A news "Hype Radar" telegraphs incoming trends (a movie
  drop, a reissue glut) a day or two before they move prices, so you can
  anticipate and pre-buy.
- **✈️ A US map.** Fly between 10 cities, each with its own specialties; airfare
  scales with distance.
- **⭐ Leveling & perks.** Earn XP from flips, grades, and enshrinements. Level
  up to pick perks (Sharp Eye, Negotiator, Master Restorer, Frequent Flyer,
  Connoisseur, Grading Insider, Big Case, Trendsetter) that bend the game your
  way.

## Running locally

```bash
npm install
npm run dev      # start the dev server (default http://localhost:5173)
npm run build    # production build
npm run preview  # preview the production build
npm test         # run the game-engine unit tests (Vitest)
```

## Project structure

```
src/
  main.jsx              # React entry point
  App.jsx               # Orchestrator: tabs, modals, action wiring
  styles.css            # Retro-terminal-meets-modern styling
  game/
    data.js             # Static data: toys, cities, grails, perks, tuning
    logic.js            # Pure game engine (never mutates state)
    logic.test.js       # Unit tests for the engine
  components/
    ui.jsx              # Header + shared bits (badges, formatters)
    Market.jsx          # Listings & auction cards
    Case.jsx            # Your inventory: sell / grade / restore / enshrine
    Collection.jsx      # The Grand Collection tracker (win condition)
    Sidebar.jsx         # Level/perks, Hype Radar, travel, log
    Modals.jsx          # Haggle, auction bidding, level-up perk choice
    Screens.jsx         # Title & game-over screens
```

The engine in `src/game/logic.js` is pure (no React) and never mutates its
input state, which keeps it easy to reason about and unit test (27 tests).

---

*A parody homage that grew its own game. All hunts, no felonies.*
