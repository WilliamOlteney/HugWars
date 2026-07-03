// Pure game engine for HugWars: Grand Collection.
// No React here so it stays unit-testable. Transition functions never mutate
// their input; they return either { ok, state?, error? } for player actions or
// { state, messages } for time-advancing steps.

import {
  CITIES,
  CITY_BY_ID,
  CONDITIONS,
  CONDITION_BY_ID,
  GAME_CONFIG,
  GRAND_COLLECTION,
  PERK_BY_ID,
  RARITY,
  STARTING_CITY,
  TOY_TYPES,
  TREND_TEMPLATES,
  TYPE_BY_ID,
} from './data.js'

// --- RNG helpers -----------------------------------------------------------

let _uid = 0
export function makeUid(prefix = 'i') {
  _uid += 1
  return `${prefix}${_uid}_${Math.floor(Math.random() * 1e6)}`
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function randFloat(min, max) {
  return Math.random() * (max - min) + min
}
function chance(p) {
  return Math.random() < p
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}
function weightedPick(entries) {
  // entries: [{ item, weight }]
  const total = entries.reduce((s, e) => s + e.weight, 0)
  let r = Math.random() * total
  for (const e of entries) {
    r -= e.weight
    if (r <= 0) return e.item
  }
  return entries[entries.length - 1].item
}

function hasPerk(state, id) {
  return state.perks.includes(id)
}

// --- Valuation -------------------------------------------------------------

export function gradeMult(grade) {
  if (grade == null) return 1
  if (grade >= 9.5) return 5
  if (grade >= 9) return 3.6
  if (grade >= 8) return 2.3
  if (grade >= 7) return 1.5
  return 1.15
}

// Combined multiplier from all *active* hype trends touching a category.
export function trendMultFor(category, trends) {
  let mult = 1
  for (const t of trends) {
    if (t.phase === 'active' && t.category === category) {
      mult *= 1 + t.dir * t.strength
    }
  }
  return mult
}

// Market value of an instance. A *known* fake is nearly worthless; an unknown
// fake still appears full value (that's the trap).
export function valueOf(instance, trends = []) {
  const type = TYPE_BY_ID[instance.typeId]
  if (!type) return 0
  if (instance.authenticated && instance.isFake) return Math.round(type.base * 0.02)
  const cond = CONDITION_BY_ID[instance.condition].mult
  const g = gradeMult(instance.grade)
  const trend = trendMultFor(type.category, trends)
  return Math.round(type.base * cond * g * trend)
}

// --- Instance / listing factories -----------------------------------------

function pickTypeForCity(city, state) {
  const connoisseur = hasPerk(state, 'connoisseur')
  const entries = TOY_TYPES.map((t) => {
    let w = RARITY[t.rarity].weight
    if (city.specialties.includes(t.category)) w *= 2.2
    if (connoisseur && t.rarity === 'rare') w *= 1.8
    if (connoisseur && t.rarity === 'grail') w *= 2.6
    return { item: t, weight: w }
  })
  return weightedPick(entries)
}

function pickCondition(type) {
  // Grails skew toward higher, more valuable conditions.
  const grail = type.rarity === 'grail'
  const table = grail
    ? { poor: 6, good: 16, complete: 30, boxed: 28, sealed: 20 }
    : { poor: 14, good: 24, complete: 33, boxed: 20, sealed: 9 }
  return weightedPick(Object.entries(table).map(([id, weight]) => ({ item: id, weight })))
}

function makeListing(city, state) {
  const type = pickTypeForCity(city, state)
  const condition = pickCondition(type)
  const isFake = chance(type.fakeRisk)

  const base = { typeId: type.id, condition, grade: null, authenticated: false, isFake }
  let value = valueOf({ ...base, isFake: false, authenticated: false }, state.trends)

  // Deals swing above and below fair value. Specialty cities run a bit cheaper.
  let ask = value * randFloat(0.72, 1.32)
  if (city.specialties.includes(type.category)) ask *= 0.9
  // Fakes are often priced as "too good to be true".
  if (isFake) ask *= randFloat(0.55, 0.85)

  const revealedFake = isFake && hasPerk(state, 'sharp_eye') && chance(0.35)

  return {
    ...base,
    uid: makeUid('lst'),
    askPrice: Math.max(5, Math.round(ask)),
    revealedFake,
    authenticated: revealedFake, // sharp-eye spot counts as knowing
  }
}

function makeAuction(city, state) {
  // Auctions favour rares and grails — the good stuff.
  const entries = TOY_TYPES.filter((t) => t.rarity === 'rare' || t.rarity === 'grail').map((t) => {
    let w = t.rarity === 'grail' ? 3 : 6
    if (city.specialties.includes(t.category)) w *= 2
    if (hasPerk(state, 'connoisseur') && t.rarity === 'grail') w *= 2.5
    return { item: t, weight: w }
  })
  const type = weightedPick(entries)
  const condition = pickCondition(type)
  const isFake = chance(type.fakeRisk * 0.7)
  const value = valueOf({ typeId: type.id, condition, grade: null, isFake: false, authenticated: false }, state.trends)
  const npcMax = Math.round(value * randFloat(0.7, 1.05))
  const startBid = Math.round(npcMax * randFloat(0.35, 0.55))
  return {
    uid: makeUid('auc'),
    typeId: type.id,
    condition,
    grade: null,
    authenticated: false,
    isFake,
    isAuction: true,
    startBid,
    npcMax,
    estValue: value,
  }
}

export function generateMarket(state) {
  const city = CITY_BY_ID[state.city]
  const listings = []
  const count = randInt(5, 7)
  for (let i = 0; i < count; i++) listings.push(makeListing(city, state))
  const auctions = []
  if (chance(0.55)) auctions.push(makeAuction(city, state))
  if (chance(0.15)) auctions.push(makeAuction(city, state))
  return { listings, auctions }
}

// --- Trends / news ---------------------------------------------------------

function spawnTrend(state) {
  const template = pick(TREND_TEMPLATES)
  const incomingDays = hasPerk(state, 'trendsetter') ? randInt(2, 3) : randInt(1, 2)
  return {
    id: makeUid('trend'),
    headline: template.headline,
    category: template.category,
    dir: template.dir,
    strength: template.dir > 0 ? randFloat(0.35, 0.6) : randFloat(0.3, 0.45),
    phase: 'incoming',
    daysLeft: incomingDays,
  }
}

function advanceTrends(state) {
  const messages = []
  let trends = state.trends
    .map((t) => {
      const next = { ...t, daysLeft: t.daysLeft - 1 }
      if (next.daysLeft <= 0) {
        if (next.phase === 'incoming') {
          next.phase = 'active'
          next.daysLeft = randInt(2, 4)
          messages.push(
            `${next.dir > 0 ? '📈' : '📉'} Trend now LIVE: ${next.headline} (${next.category} ${next.dir > 0 ? 'up' : 'down'})`,
          )
        } else {
          next.phase = 'expired'
        }
      }
      return next
    })
    .filter((t) => t.phase !== 'expired')

  if (trends.length < GAME_CONFIG.maxTrends && chance(0.55)) {
    const t = spawnTrend(state)
    trends = [...trends, t]
    messages.push(`🗞️ Incoming: ${t.headline}`)
  }
  return { trends, messages }
}

// --- Initial state ---------------------------------------------------------

export function createInitialState() {
  const state = {
    day: 1,
    cash: GAME_CONFIG.startingCash,
    capacity: GAME_CONFIG.startingCapacity,
    city: STARTING_CITY,
    inventory: [],
    market: { listings: [], auctions: [] },
    collection: {}, // typeId -> enshrined instance snapshot
    grading: [], // { instance, returnDay }
    trends: [],
    xp: 0,
    level: 1,
    xpToNext: GAME_CONFIG.xpBase,
    perks: [],
    pendingPerks: 0,
    stats: { flips: 0, profit: 0, fakesBought: 0 },
    log: [
      'You quit your job to flip toys full time.',
      'Goal: assemble the Grand Collection — one of every legendary grail.',
      'Hunt deals, grade the gems, and beware fakes.',
    ],
    gameOver: false,
    won: false,
  }
  // Seed a first trend and market.
  state.trends = [spawnTrend(state)]
  state.market = generateMarket(state)
  return state
}

// --- Inventory helpers -----------------------------------------------------

export function freeSpace(state) {
  return state.capacity - state.inventory.length
}

export function collectionProgress(state) {
  const filled = GRAND_COLLECTION.filter((slot) => state.collection[slot.typeId]).length
  return { filled, total: GRAND_COLLECTION.length }
}

export function netWorth(state) {
  const inv = state.inventory.reduce((s, i) => s + valueOf(i, state.trends), 0)
  const coll = Object.values(state.collection).reduce((s, i) => s + valueOf(i, state.trends), 0)
  return Math.round(state.cash + inv + coll)
}

// Does an instance satisfy a Grand Collection slot's requirement?
export function meetsRequirement(instance, slot) {
  if (instance.typeId !== slot.typeId) return false
  if (instance.isFake) return false
  const rank = CONDITION_BY_ID[instance.condition].rank
  const minRank = CONDITION_BY_ID[slot.minCondition].rank
  if (rank < minRank) return false
  if (slot.minGrade != null && (instance.grade == null || instance.grade < slot.minGrade)) return false
  return true
}

// --- XP / leveling ---------------------------------------------------------

function addXp(state, amount) {
  let xp = state.xp + amount
  let level = state.level
  let xpToNext = state.xpToNext
  let pendingPerks = state.pendingPerks
  const messages = []
  while (xp >= xpToNext) {
    xp -= xpToNext
    level += 1
    pendingPerks += 1
    xpToNext = Math.round(GAME_CONFIG.xpBase * Math.pow(GAME_CONFIG.xpGrowth, level - 1))
    messages.push(`⭐ Level ${level}! Choose a perk.`)
  }
  return { patch: { xp, level, xpToNext, pendingPerks }, messages }
}

export function availablePerks(state) {
  return Object.keys(PERK_BY_ID).filter((id) => !state.perks.includes(id))
}

export function choosePerk(state, perkId) {
  if (state.pendingPerks <= 0) return { ok: false, error: 'No perk to choose right now.' }
  if (state.perks.includes(perkId)) return { ok: false, error: 'You already have that perk.' }
  if (!PERK_BY_ID[perkId]) return { ok: false, error: 'Unknown perk.' }
  const next = { ...state, perks: [...state.perks, perkId], pendingPerks: state.pendingPerks - 1 }
  if (perkId === 'bigcase') next.capacity = state.capacity + 8
  return { ok: true, state: next, message: `${PERK_BY_ID[perkId].emoji} Perk unlocked: ${PERK_BY_ID[perkId].name}.` }
}

// --- Buying / haggling / authenticating ------------------------------------

function listingToInstance(listing) {
  return {
    uid: makeUid('own'),
    typeId: listing.typeId,
    condition: listing.condition,
    grade: listing.grade,
    authenticated: listing.authenticated || false,
    isFake: listing.isFake,
  }
}

function withXp(state, amount) {
  const { patch, messages } = addXp(state, amount)
  return { state: { ...state, ...patch }, messages }
}

export function buyListing(state, uid) {
  const listing = state.market.listings.find((l) => l.uid === uid)
  if (!listing) return { ok: false, error: 'That listing is gone.' }
  if (listing.askPrice > state.cash) return { ok: false, error: "You can't afford that." }
  if (freeSpace(state) <= 0) return { ok: false, error: 'Your collection case is full.' }

  const instance = listingToInstance(listing)
  const listings = state.market.listings.filter((l) => l.uid !== uid)
  let next = {
    ...state,
    cash: state.cash - listing.askPrice,
    inventory: [...state.inventory, instance],
    market: { ...state.market, listings },
  }
  const xpRes = withXp(next, 6)
  next = xpRes.state

  const type = TYPE_BY_ID[listing.typeId]
  const messages = [`Bought ${type.name} (${CONDITION_BY_ID[listing.condition].name}) for $${listing.askPrice.toLocaleString()}.`, ...xpRes.messages]
  if (instance.isFake && !instance.authenticated) {
    // Not revealed yet — a nasty surprise for later.
    next = { ...next, stats: { ...next.stats, fakesBought: next.stats.fakesBought + 1 } }
  }
  return { ok: true, state: next, messages }
}

export function authenticateListing(state, uid) {
  const listing = state.market.listings.find((l) => l.uid === uid)
  if (!listing) return { ok: false, error: 'That listing is gone.' }
  if (listing.authenticated) return { ok: false, error: 'Already authenticated.' }
  if (state.cash < GAME_CONFIG.authFee) return { ok: false, error: "Can't afford the authentication fee." }

  const listings = state.market.listings.map((l) =>
    l.uid === uid ? { ...l, authenticated: true, revealedFake: l.isFake } : l,
  )
  const next = { ...state, cash: state.cash - GAME_CONFIG.authFee, market: { ...state.market, listings } }
  const msg = listing.isFake
    ? `🚫 Authentication: it's a FAKE ${TYPE_BY_ID[listing.typeId].name}! Dodged that one.`
    : `✅ Authentication: genuine ${TYPE_BY_ID[listing.typeId].name}.`
  return { ok: true, state: next, message: msg }
}

// Single-shot haggle. Returns result 'accepted' | 'countered' | 'walked'.
// On 'accepted' the purchase is already applied to the returned state.
// On 'countered' the listing's ask is lowered to the counter offer.
export function makeOffer(state, uid, offer) {
  const listing = state.market.listings.find((l) => l.uid === uid)
  if (!listing) return { ok: false, error: 'That listing is gone.' }
  if (offer <= 0) return { ok: false, error: 'Enter an offer.' }
  if (offer > state.cash) return { ok: false, error: "You can't afford that offer." }

  const ratio = offer / listing.askPrice
  const negotiator = hasPerk(state, 'negotiator')
  const acceptAt = negotiator ? 0.72 : 0.85
  const counterFloor = acceptAt - 0.18

  if (ratio >= acceptAt - randFloat(0, 0.04)) {
    // Accepted — buy at the offered price.
    if (freeSpace(state) <= 0) return { ok: false, error: 'Your collection case is full.' }
    const instance = listingToInstance(listing)
    const listings = state.market.listings.filter((l) => l.uid !== uid)
    let next = {
      ...state,
      cash: state.cash - offer,
      inventory: [...state.inventory, instance],
      market: { ...state.market, listings },
    }
    const xpRes = withXp(next, 8)
    next = xpRes.state
    if (instance.isFake && !instance.authenticated) {
      next = { ...next, stats: { ...next.stats, fakesBought: next.stats.fakesBought + 1 } }
    }
    return {
      ok: true,
      result: 'accepted',
      state: next,
      messages: [`🤝 Deal! Bought ${TYPE_BY_ID[listing.typeId].name} for $${offer.toLocaleString()}.`, ...xpRes.messages],
    }
  }

  if (ratio >= counterFloor) {
    const counter = Math.round((offer + listing.askPrice) / 2)
    const listings = state.market.listings.map((l) => (l.uid === uid ? { ...l, askPrice: counter } : l))
    return {
      ok: true,
      result: 'countered',
      state: { ...state, market: { ...state.market, listings } },
      messages: [`🔁 Seller counters at $${counter.toLocaleString()}.`],
    }
  }

  // Insultingly low — seller may walk.
  if (chance(0.6)) {
    const listings = state.market.listings.filter((l) => l.uid !== uid)
    return {
      ok: true,
      result: 'walked',
      state: { ...state, market: { ...state.market, listings } },
      messages: ['🚶 Insulted, the seller walks off. Listing gone.'],
    }
  }
  return { ok: true, result: 'rejected', state, messages: ['🙅 Seller flatly refuses. Try higher.'] }
}

// --- Auctions --------------------------------------------------------------

export function bidAuction(state, uid, bid) {
  const auction = state.market.auctions.find((a) => a.uid === uid)
  if (!auction) return { ok: false, error: 'That lot has closed.' }
  if (bid <= 0) return { ok: false, error: 'Enter a bid.' }
  if (bid > state.cash) return { ok: false, error: "You can't cover that bid." }
  if (bid < auction.startBid) return { ok: false, error: `Bidding opens at $${auction.startBid.toLocaleString()}.` }
  if (freeSpace(state) <= 0) return { ok: false, error: 'Your collection case is full.' }

  const auctions = state.market.auctions.filter((a) => a.uid !== uid)

  if (bid <= auction.npcMax) {
    return {
      ok: true,
      result: 'lost',
      state: { ...state, market: { ...state.market, auctions } },
      messages: [`🔨 Outbid! The hammer fell at $${auction.npcMax.toLocaleString()}.`],
    }
  }

  // You win — pay just one increment above the underbidder.
  const pay = Math.min(bid, auction.npcMax + randInt(50, 250))
  const instance = {
    uid: makeUid('own'),
    typeId: auction.typeId,
    condition: auction.condition,
    grade: auction.grade,
    authenticated: false,
    isFake: auction.isFake,
  }
  let next = {
    ...state,
    cash: state.cash - pay,
    inventory: [...state.inventory, instance],
    market: { ...state.market, auctions },
  }
  const xpRes = withXp(next, 14)
  next = xpRes.state
  if (instance.isFake) next = { ...next, stats: { ...next.stats, fakesBought: next.stats.fakesBought + 1 } }
  return {
    ok: true,
    result: 'won',
    state: next,
    messages: [`🏆 SOLD to you for $${pay.toLocaleString()}: ${TYPE_BY_ID[auction.typeId].name}!`, ...xpRes.messages],
  }
}

// --- Selling ---------------------------------------------------------------

function sellBid(instance, state) {
  const city = CITY_BY_ID[state.city]
  const type = TYPE_BY_ID[instance.typeId]
  let value = valueOf(instance, state.trends)
  // Selling a fake: it gets caught and you get scrap.
  if (instance.isFake) return { price: Math.round(type.base * 0.02), caughtFake: true }
  let demand = randFloat(0.82, 0.96)
  if (city.specialties.includes(type.category)) demand += 0.08
  if (hasPerk(state, 'trendsetter') && trendMultFor(type.category, state.trends) > 1) demand += 0.1
  return { price: Math.round(value * demand), caughtFake: false }
}

export function quoteSell(state, uid) {
  const instance = state.inventory.find((i) => i.uid === uid)
  if (!instance) return null
  return sellBid(instance, state)
}

export function sellInstance(state, uid) {
  const instance = state.inventory.find((i) => i.uid === uid)
  if (!instance) return { ok: false, error: 'You no longer own that.' }
  const { price, caughtFake } = sellBid(instance, state)
  const inventory = state.inventory.filter((i) => i.uid !== uid)
  let next = {
    ...state,
    cash: state.cash + price,
    inventory,
    stats: { ...state.stats, flips: state.stats.flips + 1, profit: state.stats.profit + price },
  }
  const messages = []
  const type = TYPE_BY_ID[instance.typeId]
  if (caughtFake) {
    messages.push(`🚨 The buyer spotted a FAKE ${type.name}! You got just $${price.toLocaleString()}.`)
  } else {
    messages.push(`Sold ${type.name} for $${price.toLocaleString()}.`)
    const xpRes = withXp(next, 5)
    next = xpRes.state
    messages.push(...xpRes.messages)
  }
  return { ok: true, state: next, messages }
}

// --- Grading ---------------------------------------------------------------

export function gradingFeeFor(state) {
  return hasPerk(state, 'insider') ? Math.round(GAME_CONFIG.gradingFee * 0.6) : GAME_CONFIG.gradingFee
}

export function sendToGrading(state, uid) {
  const instance = state.inventory.find((i) => i.uid === uid)
  if (!instance) return { ok: false, error: 'You no longer own that.' }
  if (instance.grade != null) return { ok: false, error: 'Already graded.' }
  const fee = gradingFeeFor(state)
  if (state.cash < fee) return { ok: false, error: "Can't afford the grading fee." }

  const days = hasPerk(state, 'insider') ? 1 : GAME_CONFIG.gradingDays
  const inventory = state.inventory.filter((i) => i.uid !== uid)
  const grading = [...state.grading, { instance, returnDay: state.day + days }]
  return {
    ok: true,
    state: { ...state, cash: state.cash - fee, inventory, grading },
    message: `📮 Sent ${TYPE_BY_ID[instance.typeId].name} to grading — back in ${days} day(s).`,
  }
}

function rollGrade(instance, state) {
  const baseByCond = { poor: 4.5, good: 6, complete: 7.5, boxed: 8.5, sealed: 9.2 }
  let g = baseByCond[instance.condition] + randFloat(-0.9, 0.9)
  if (hasPerk(state, 'insider')) g += 0.5
  g = Math.max(1, Math.min(10, g))
  return Math.round(g * 2) / 2 // nearest 0.5
}

// Called during travel to return graded items. Returns { inventory, grading, messages }.
function processGrading(state) {
  const messages = []
  const stillOut = []
  let inventory = state.inventory
  for (const entry of state.grading) {
    if (entry.returnDay > state.day) {
      stillOut.push(entry)
      continue
    }
    const type = TYPE_BY_ID[entry.instance.typeId]
    if (entry.instance.isFake) {
      const returned = { ...entry.instance, authenticated: true }
      inventory = [...inventory, returned]
      messages.push(`💥 Grading came back: your ${type.name} is a FAKE. Slabbed as counterfeit.`)
    } else {
      const grade = rollGrade(entry.instance, state)
      const returned = { ...entry.instance, grade, authenticated: true }
      inventory = [...inventory, returned]
      messages.push(`💎 Graded: ${type.name} scored ${grade.toFixed(1)}/10!`)
    }
  }
  return { inventory, grading: stillOut, messages }
}

// --- Restoration -----------------------------------------------------------

export function restoreCost(state, instance) {
  const value = valueOf({ ...instance, isFake: false, authenticated: false }, state.trends)
  let cost = GAME_CONFIG.restoreBaseCost + Math.round(value * 0.15)
  if (hasPerk(state, 'restorer')) cost = Math.round(cost * 0.6)
  return cost
}

export function canRestore(instance) {
  // Only Poor/Good can be restored, and never faked up to Sealed.
  return CONDITION_BY_ID[instance.condition].rank <= 1
}

export function restore(state, uid) {
  const instance = state.inventory.find((i) => i.uid === uid)
  if (!instance) return { ok: false, error: 'You no longer own that.' }
  if (!canRestore(instance)) return { ok: false, error: 'This is already too pristine to restore.' }
  const cost = restoreCost(state, instance)
  if (state.cash < cost) return { ok: false, error: "Can't afford the restoration." }

  const success = chance(hasPerk(state, 'restorer') ? 0.9 : 0.6)
  const nextRank = CONDITION_BY_ID[instance.condition].rank + 1
  const nextCond = CONDITIONS.find((c) => c.rank === nextRank).id
  const inventory = state.inventory.map((i) =>
    i.uid === uid && success ? { ...i, condition: nextCond } : i,
  )
  const type = TYPE_BY_ID[instance.typeId]
  return {
    ok: true,
    state: { ...state, cash: state.cash - cost, inventory },
    message: success
      ? `🔧 Restored ${type.name} up to ${CONDITION_BY_ID[nextCond].name}!`
      : `🔧 Restoration of ${type.name} failed — no change. ($${cost.toLocaleString()} spent.)`,
  }
}

// --- Enshrining into the Grand Collection ----------------------------------

export function enshrine(state, uid) {
  const instance = state.inventory.find((i) => i.uid === uid)
  if (!instance) return { ok: false, error: 'You no longer own that.' }
  const type = TYPE_BY_ID[instance.typeId]
  if (type.rarity !== 'grail') return { ok: false, error: 'Only grail items belong in the Grand Collection.' }

  const slot = GRAND_COLLECTION.find((s) => s.typeId === instance.typeId)
  if (!slot) return { ok: false, error: 'Not part of the Grand Collection.' }
  if (state.collection[instance.typeId]) return { ok: false, error: 'That slot is already filled.' }

  if (instance.isFake) {
    // Enshrining exposes the fake.
    const inventory = state.inventory.filter((i) => i.uid !== uid)
    return {
      ok: true,
      state: { ...state, inventory, stats: { ...state.stats } },
      message: `💔 You went to enshrine it and realized ${type.name} is a FAKE. Trashed.`,
    }
  }
  if (!meetsRequirement(instance, slot)) {
    const need = requirementText(slot)
    return { ok: false, error: `Doesn't meet the requirement (${need}).` }
  }

  const inventory = state.inventory.filter((i) => i.uid !== uid)
  const collection = { ...state.collection, [instance.typeId]: { ...instance, authenticated: true } }
  let next = { ...state, inventory, collection }
  const xpRes = withXp(next, 60)
  next = xpRes.state

  const progress = collectionProgress(next)
  const messages = [`🏛️ Enshrined ${type.name} in the Grand Collection! (${progress.filled}/${progress.total})`, ...xpRes.messages]
  if (progress.filled >= progress.total) {
    next = { ...next, gameOver: true, won: true }
    messages.push('👑 THE GRAND COLLECTION IS COMPLETE! You are a legend.')
  }
  return { ok: true, state: next, messages }
}

export function requirementText(slot) {
  const cond = CONDITION_BY_ID[slot.minCondition].name
  return slot.minGrade != null ? `${cond}+ and graded ${slot.minGrade}+` : `${cond}+`
}

// --- Travel ----------------------------------------------------------------

export function airfare(fromId, toId, state) {
  const a = CITY_BY_ID[fromId]
  const b = CITY_BY_ID[toId]
  const dist = Math.hypot(a.x - b.x, a.y - b.y)
  let fare = Math.round(60 + dist * 3.4)
  if (state && hasPerk(state, 'flyer')) fare = Math.round(fare * 0.6)
  return fare
}

function applyRoadEvents(state) {
  const messages = []
  let next = { ...state, inventory: [...state.inventory] }
  const city = CITY_BY_ID[next.city]

  // Theft (scaled by destination risk).
  if (chance(city.risk) && next.inventory.length > 0) {
    // Thieves grab something cheap-looking, not your graded slabs.
    const ungraded = next.inventory.filter((i) => i.grade == null)
    const victim = ungraded.length ? pick(ungraded) : pick(next.inventory)
    next.inventory = next.inventory.filter((i) => i.uid !== victim.uid)
    messages.push(`🥷 Baggage handler swiped your ${TYPE_BY_ID[victim.typeId].name}!`)
  }

  // Lucky find at a yard sale on the way.
  if (chance(0.14) && freeSpace(next) > 0) {
    const type = weightedPick(TOY_TYPES.map((t) => ({ item: t, weight: RARITY[t.rarity].weight })))
    const instance = {
      uid: makeUid('own'),
      typeId: type.id,
      condition: pickCondition(type),
      grade: null,
      authenticated: false,
      isFake: chance(type.fakeRisk),
    }
    next.inventory = [...next.inventory, instance]
    messages.push(`🎁 Roadside find: a ${TYPE_BY_ID[type.id].name} for free!`)
  }

  // Cash windfall.
  if (chance(0.08)) {
    const gain = randInt(120, 600)
    next.cash += gain
    messages.push(`💵 A collector paid you $${gain.toLocaleString()} for a hot tip.`)
  }

  return { state: next, messages }
}

export function travel(state, cityId) {
  if (state.gameOver) return { state, messages: ['The game is over.'], noDay: true }
  if (cityId === state.city) return { state, messages: ["You're already here."], noDay: true }
  const fare = airfare(state.city, cityId, state)
  if (fare > state.cash) return { state, messages: [`✈️ You can't afford the $${fare.toLocaleString()} airfare.`], noDay: true, blocked: true }

  let next = { ...state, day: state.day + 1, city: cityId, cash: state.cash - fare }
  const messages = [`✈️ Flew to ${CITY_BY_ID[cityId].name} for $${fare.toLocaleString()}.`]

  // Grading returns.
  const grad = processGrading(next)
  next = { ...next, inventory: grad.inventory, grading: grad.grading }
  messages.push(...grad.messages)

  // Trends advance.
  const tr = advanceTrends(next)
  next = { ...next, trends: tr.trends }
  messages.push(...tr.messages)

  // Road events.
  const ev = applyRoadEvents(next)
  next = ev.state
  messages.push(...ev.messages)

  // Fresh market.
  next = { ...next, market: generateMarket(next) }

  return { state: next, messages }
}

// --- Retire / scoring ------------------------------------------------------

export function retire(state) {
  return { ...state, gameOver: true, won: collectionProgress(state).filled >= GRAND_COLLECTION.length }
}

export function scoreRank(state) {
  const { filled, total } = collectionProgress(state)
  if (filled >= total) return { title: 'Grand Collector', emoji: '👑' }
  if (filled >= total * 0.75) return { title: 'Legendary Curator', emoji: '💎' }
  if (filled >= total * 0.5) return { title: 'Serious Collector', emoji: '🏆' }
  if (filled >= 1) return { title: 'Rising Hunter', emoji: '📈' }
  return { title: 'Weekend Flipper', emoji: '🫤' }
}

export {
  CITIES,
  CITY_BY_ID,
  CONDITIONS,
  CONDITION_BY_ID,
  GAME_CONFIG,
  GRAND_COLLECTION,
  PERK_BY_ID,
  TOY_TYPES,
  TYPE_BY_ID,
}
