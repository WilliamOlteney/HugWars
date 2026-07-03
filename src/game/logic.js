// Pure game logic for Toy Wars. No React here so it can be unit tested.

import { GAME_CONFIG, ITEMS, LOCATIONS, STARTING_LOCATION } from './data.js'

// --- Small RNG helpers -----------------------------------------------------

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function chance(p) {
  return Math.random() < p
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

// --- Market pricing --------------------------------------------------------

// Generate the price list for the market on arrival at a location.
// Not every item is available every day, mimicking the original game.
// Some items get a random "spike" (hot) or "crash" (glut) modifier.
export function generateMarket() {
  const prices = {}
  const events = [] // human-readable market notes shown to the player

  for (const item of ITEMS) {
    // ~75% chance an item is on the shelves today.
    if (!chance(0.75)) continue

    let price = randInt(item.min, item.max)
    const spikeChance = item.volatile ? 0.12 : 0.07
    const crashChance = item.volatile ? 0.12 : 0.07

    if (chance(spikeChance)) {
      const mult = randInt(3, 6)
      price = Math.round(price * mult)
      events.push(`🔥 ${item.name} are HOT right now — collectors are paying top dollar!`)
    } else if (chance(crashChance)) {
      price = Math.max(item.min, Math.round(price * 0.35))
      events.push(`📉 The market is flooded with ${item.name}. Prices have crashed!`)
    }

    prices[item.id] = price
  }

  // Guarantee at least a couple of items are available.
  if (Object.keys(prices).length < 2) {
    for (const item of ITEMS.slice(0, 3)) {
      prices[item.id] = randInt(item.min, item.max)
    }
  }

  return { prices, events }
}

// --- Inventory helpers -----------------------------------------------------

export function totalUnits(inventory) {
  return Object.values(inventory).reduce((sum, n) => sum + n, 0)
}

export function freeSpace(state) {
  return state.capacity - totalUnits(state.inventory)
}

// Net worth = cash + bank + value of inventory at current prices - debt.
export function netWorth(state) {
  const invValue = Object.entries(state.inventory).reduce((sum, [id, qty]) => {
    const price = state.market.prices[id] ?? 0
    return sum + price * qty
  }, 0)
  return Math.round(state.cash + state.bank + invValue - state.debt)
}

// --- Initial state ---------------------------------------------------------

export function createInitialState() {
  const inventory = {}
  const { prices, events } = generateMarket()
  return {
    day: 1,
    cash: GAME_CONFIG.startingCash,
    debt: GAME_CONFIG.startingDebt,
    bank: GAME_CONFIG.startingBank,
    capacity: GAME_CONFIG.startingCapacity,
    location: STARTING_LOCATION,
    inventory,
    market: { prices, events },
    log: [
      'You inherited a storage unit and a chunky loan from Uncle Sal.',
      'Flip toys across markets and pay him back before Day 30.',
    ],
    gameOver: false,
  }
}

// --- Transactions ----------------------------------------------------------

// Returns { ok, state?, error? }. Never mutates the input state.
export function buy(state, itemId, qty) {
  const price = state.market.prices[itemId]
  if (price == null) return { ok: false, error: 'That item is not for sale here.' }
  if (qty <= 0) return { ok: false, error: 'Enter a quantity greater than zero.' }

  const cost = price * qty
  if (cost > state.cash) return { ok: false, error: "You can't afford that many." }
  if (qty > freeSpace(state)) return { ok: false, error: 'Not enough room in your display case.' }

  const inventory = { ...state.inventory, [itemId]: (state.inventory[itemId] ?? 0) + qty }
  return {
    ok: true,
    state: { ...state, cash: state.cash - cost, inventory },
  }
}

export function sell(state, itemId, qty) {
  const price = state.market.prices[itemId]
  if (price == null) return { ok: false, error: "There's no buyer for that here." }
  if (qty <= 0) return { ok: false, error: 'Enter a quantity greater than zero.' }

  const owned = state.inventory[itemId] ?? 0
  if (qty > owned) return { ok: false, error: "You don't own that many." }

  const inventory = { ...state.inventory }
  inventory[itemId] = owned - qty
  if (inventory[itemId] === 0) delete inventory[itemId]

  return {
    ok: true,
    state: { ...state, cash: state.cash + price * qty, inventory },
  }
}

// --- Bank & loan shark -----------------------------------------------------

export function deposit(state, amount) {
  if (amount <= 0) return { ok: false, error: 'Enter an amount greater than zero.' }
  if (amount > state.cash) return { ok: false, error: "You don't have that much cash." }
  return { ok: true, state: { ...state, cash: state.cash - amount, bank: state.bank + amount } }
}

export function withdraw(state, amount) {
  if (amount <= 0) return { ok: false, error: 'Enter an amount greater than zero.' }
  if (amount > state.bank) return { ok: false, error: "You don't have that much banked." }
  return { ok: true, state: { ...state, cash: state.cash + amount, bank: state.bank - amount } }
}

export function payLoan(state, amount) {
  if (amount <= 0) return { ok: false, error: 'Enter an amount greater than zero.' }
  if (amount > state.cash) return { ok: false, error: "You don't have that much cash." }
  if (amount > state.debt) return { ok: false, error: "That's more than you owe." }
  return { ok: true, state: { ...state, cash: state.cash - amount, debt: state.debt - amount } }
}

// --- Random travel events --------------------------------------------------

// Applied when arriving at a new location. Returns { state, messages }.
function applyRandomEvents(state) {
  const messages = []
  let next = { ...state, inventory: { ...state.inventory } }

  // Uncle Sal shakes you down: lose some toys ("customs"/"cops" analog).
  if (chance(0.12) && totalUnits(next.inventory) > 0) {
    const ownedIds = Object.keys(next.inventory)
    const target = pick(ownedIds)
    const item = ITEMS.find((i) => i.id === target)
    const lost = Math.max(1, Math.floor(next.inventory[target] * (randInt(20, 60) / 100)))
    next.inventory[target] -= lost
    if (next.inventory[target] <= 0) delete next.inventory[target]
    messages.push(`🚨 A customs sweep seized ${lost} ${item.name}! Should've kept the receipts.`)
  }

  // Free stash: found abandoned inventory.
  if (chance(0.1)) {
    const item = pick(ITEMS)
    const space = next.capacity - totalUnits(next.inventory)
    const found = Math.min(space, randInt(3, 12))
    if (found > 0) {
      next.inventory[item.id] = (next.inventory[item.id] ?? 0) + found
      messages.push(`🎁 Jackpot! You found ${found} ${item.name} in a forgotten storage locker.`)
    }
  }

  // Mugging: lose some cash.
  if (chance(0.08) && next.cash > 100) {
    const lost = Math.round(next.cash * (randInt(10, 30) / 100))
    next.cash -= lost
    messages.push(`💸 A rival scalper mugged you and took $${lost.toLocaleString()}!`)
  }

  // Windfall: a collector overpays you on the spot.
  if (chance(0.07)) {
    const gain = randInt(150, 800)
    next.cash += gain
    messages.push(`🤝 A desperate collector paid you $${gain.toLocaleString()} for a tip. Nice.`)
  }

  // Capacity upgrade offer (auto-taken if affordable, cheap).
  if (chance(0.09)) {
    const cost = randInt(200, 500)
    const extra = randInt(20, 40)
    if (next.cash >= cost) {
      next.cash -= cost
      next.capacity += extra
      messages.push(`🧰 Bought a bigger display case (+${extra} slots) for $${cost.toLocaleString()}.`)
    }
  }

  return { state: next, messages }
}

// Advance time: accrue interest and roll the day counter.
function accrueDaily(state) {
  const debt = Math.round(state.debt * (1 + GAME_CONFIG.loanInterestRate))
  const bank = Math.round(state.bank * (1 + GAME_CONFIG.bankInterestRate))
  return { ...state, debt, bank }
}

// Travel to a location. Consumes a day, accrues interest, rolls events,
// and regenerates the market. Returns { state, messages }.
export function travel(state, locationId) {
  if (locationId === state.location) {
    return { state, messages: ["You're already here."], noDay: true }
  }
  if (state.gameOver) return { state, messages: ['The game is over.'], noDay: true }

  let next = accrueDaily({ ...state, day: state.day + 1, location: locationId })

  const messages = []
  const eventResult = applyRandomEvents(next)
  next = eventResult.state
  messages.push(...eventResult.messages)

  const { prices, events } = generateMarket()
  next.market = { prices, events }

  if (next.day > GAME_CONFIG.totalDays) {
    next.gameOver = true
    messages.push('⏰ Day 30 is over. Time to settle up with Uncle Sal.')
  }

  return { state: next, messages }
}

// --- Scoring ---------------------------------------------------------------

export function finalScore(state) {
  // Force-liquidation is not modeled; final score is net worth with debt paid.
  return netWorth(state)
}

export function scoreRank(score) {
  if (score >= 1000000) return { title: 'Toy Tycoon', emoji: '👑' }
  if (score >= 250000) return { title: 'Convention Kingpin', emoji: '💎' }
  if (score >= 50000) return { title: 'Serious Flipper', emoji: '💰' }
  if (score >= 10000) return { title: 'Weekend Reseller', emoji: '📈' }
  if (score >= 0) return { title: 'Broke Hobbyist', emoji: '🫤' }
  return { title: 'In the Red (Sal is not happy)', emoji: '💀' }
}

export { LOCATIONS, ITEMS, GAME_CONFIG }
