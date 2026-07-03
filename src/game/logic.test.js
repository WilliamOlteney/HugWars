import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  airfare,
  bidAuction,
  buyListing,
  choosePerk,
  collectionProgress,
  createInitialState,
  enshrine,
  freeSpace,
  gradeMult,
  makeUid,
  meetsRequirement,
  netWorth,
  restore,
  sellInstance,
  sendToGrading,
  travel,
  trendMultFor,
  valueOf,
} from './logic.js'
import { GAME_CONFIG, GRAND_COLLECTION } from './data.js'

afterEach(() => vi.restoreAllMocks())

function baseState(overrides = {}) {
  return { ...createInitialState(), inventory: [], market: { listings: [], auctions: [] }, trends: [], ...overrides }
}

function inst(overrides = {}) {
  return {
    uid: makeUid('t'),
    typeId: 'funko',
    condition: 'complete',
    grade: null,
    authenticated: false,
    isFake: false,
    ...overrides,
  }
}

describe('valuation', () => {
  it('gradeMult rewards high grades', () => {
    expect(gradeMult(null)).toBe(1)
    expect(gradeMult(9.5)).toBeGreaterThan(gradeMult(8))
    expect(gradeMult(8)).toBeGreaterThan(gradeMult(null))
  })

  it('condition raises value', () => {
    const poor = valueOf(inst({ condition: 'poor' }))
    const sealed = valueOf(inst({ condition: 'sealed' }))
    expect(sealed).toBeGreaterThan(poor)
  })

  it('a known fake is nearly worthless', () => {
    const real = valueOf(inst({ authenticated: true, isFake: false }))
    const fake = valueOf(inst({ authenticated: true, isFake: true }))
    expect(fake).toBeLessThan(real * 0.1)
  })

  it('an unknown fake still shows full value (the trap)', () => {
    const real = valueOf(inst({ authenticated: false, isFake: false }))
    const hiddenFake = valueOf(inst({ authenticated: false, isFake: true }))
    expect(hiddenFake).toBe(real)
  })

  it('active trends move value; incoming trends do not', () => {
    const active = [{ phase: 'active', category: 'figures', dir: 1, strength: 0.5 }]
    const incoming = [{ phase: 'incoming', category: 'figures', dir: 1, strength: 0.5 }]
    expect(trendMultFor('figures', active)).toBeCloseTo(1.5)
    expect(trendMultFor('figures', incoming)).toBe(1)
    expect(valueOf(inst(), active)).toBeGreaterThan(valueOf(inst(), []))
  })
})

describe('buying', () => {
  it('deducts cash, adds to inventory, removes the listing', () => {
    const listing = { uid: 'L1', typeId: 'funko', condition: 'complete', grade: null, authenticated: false, isFake: false, askPrice: 100 }
    const s = baseState({ cash: 500, market: { listings: [listing], auctions: [] } })
    const res = buyListing(s, 'L1')
    expect(res.ok).toBe(true)
    expect(res.state.cash).toBe(400)
    expect(res.state.inventory).toHaveLength(1)
    expect(res.state.market.listings).toHaveLength(0)
  })

  it('rejects when unaffordable', () => {
    const listing = { uid: 'L1', typeId: 'funko', condition: 'complete', grade: null, authenticated: false, isFake: false, askPrice: 100 }
    const s = baseState({ cash: 50, market: { listings: [listing], auctions: [] } })
    expect(buyListing(s, 'L1').ok).toBe(false)
  })

  it('rejects when the case is full', () => {
    const listing = { uid: 'L1', typeId: 'funko', condition: 'complete', grade: null, authenticated: false, isFake: false, askPrice: 1 }
    const s = baseState({ cash: 500, capacity: 1, inventory: [inst()], market: { listings: [listing], auctions: [] } })
    expect(buyListing(s, 'L1').ok).toBe(false)
  })

  it('does not mutate the input state', () => {
    const listing = { uid: 'L1', typeId: 'funko', condition: 'complete', grade: null, authenticated: false, isFake: false, askPrice: 100 }
    const s = baseState({ cash: 500, market: { listings: [listing], auctions: [] } })
    buyListing(s, 'L1')
    expect(s.cash).toBe(500)
    expect(s.inventory).toHaveLength(0)
  })
})

describe('selling', () => {
  it('adds cash and removes the item', () => {
    const item = inst({ uid: 'A', condition: 'complete' })
    const s = baseState({ cash: 0, inventory: [item] })
    const res = sellInstance(s, 'A')
    expect(res.ok).toBe(true)
    expect(res.state.cash).toBeGreaterThan(0)
    expect(res.state.inventory).toHaveLength(0)
  })

  it('a fake gets caught and pays scrap', () => {
    const item = inst({ uid: 'A', isFake: true })
    const s = baseState({ cash: 0, inventory: [item] })
    const res = sellInstance(s, 'A')
    expect(res.state.cash).toBeLessThan(valueOf(inst()) * 0.1)
    expect(res.messages.join(' ')).toMatch(/FAKE/)
  })
})

describe('auctions', () => {
  it('wins when bidding above the NPC max', () => {
    const auction = { uid: 'AU', typeId: 'robot', condition: 'complete', grade: null, authenticated: false, isFake: false, isAuction: true, startBid: 100, npcMax: 500, estValue: 700 }
    const s = baseState({ cash: 2000, market: { listings: [], auctions: [auction] } })
    const res = bidAuction(s, 'AU', 900)
    expect(res.ok).toBe(true)
    expect(res.result).toBe('won')
    expect(res.state.inventory).toHaveLength(1)
    // You pay only just above the underbidder, not your full bid.
    expect(res.state.cash).toBeGreaterThan(2000 - 900)
  })

  it('loses when bidding at or below the NPC max', () => {
    const auction = { uid: 'AU', typeId: 'robot', condition: 'complete', grade: null, authenticated: false, isFake: false, isAuction: true, startBid: 100, npcMax: 500, estValue: 700 }
    const s = baseState({ cash: 2000, market: { listings: [], auctions: [auction] } })
    const res = bidAuction(s, 'AU', 400)
    expect(res.result).toBe('lost')
    expect(res.state.inventory).toHaveLength(0)
  })
})

describe('grading', () => {
  it('queues an item and returns it graded after the delay', () => {
    const item = inst({ uid: 'G', condition: 'sealed' })
    let s = baseState({ cash: 20000, inventory: [item] })
    const sent = sendToGrading(s, 'G')
    expect(sent.ok).toBe(true)
    expect(sent.state.inventory).toHaveLength(0)
    expect(sent.state.grading).toHaveLength(1)
    // Travel enough days for it to come back.
    let cur = sent.state
    const cities = ['nyc', 'la', 'chicago', 'vegas']
    for (let i = 0; i < GAME_CONFIG.gradingDays; i++) {
      cur = travel(cur, cities[i % cities.length]).state
    }
    expect(cur.grading).toHaveLength(0)
    const returned = cur.inventory.find((i) => i.uid === 'G')
    expect(returned.grade).not.toBeNull()
    expect(returned.authenticated).toBe(true)
  })
})

describe('restoration', () => {
  it('never restores an already-pristine item', () => {
    const item = inst({ uid: 'R', condition: 'sealed' })
    const s = baseState({ cash: 5000, inventory: [item] })
    expect(restore(s, 'R').ok).toBe(false)
  })

  it('can restore a poor item (deterministically with mocked RNG)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1) // forces success roll
    const item = inst({ uid: 'R', condition: 'poor', typeId: 'g_bear' })
    const s = baseState({ cash: 5000, inventory: [item] })
    const res = restore(s, 'R')
    expect(res.ok).toBe(true)
    expect(res.state.inventory[0].condition).toBe('good')
  })
})

describe('enshrining the Grand Collection', () => {
  it('accepts a qualifying grail and tracks progress', () => {
    const item = inst({ uid: 'E', typeId: 'g_bear', condition: 'good', authenticated: true })
    const s = baseState({ inventory: [item] })
    const res = enshrine(s, 'E')
    expect(res.ok).toBe(true)
    expect(res.state.collection.g_bear).toBeTruthy()
    expect(collectionProgress(res.state).filled).toBe(1)
  })

  it('rejects a grail below the required condition', () => {
    const item = inst({ uid: 'E', typeId: 'g_bear', condition: 'poor', authenticated: true })
    const s = baseState({ inventory: [item] })
    expect(enshrine(s, 'E').ok).toBe(false)
  })

  it('meetsRequirement enforces grade floors', () => {
    const dragonSlot = GRAND_COLLECTION.find((s) => s.typeId === 'g_dragon')
    expect(meetsRequirement({ typeId: 'g_dragon', condition: 'sealed', grade: 9.5, isFake: false }, dragonSlot)).toBe(true)
    expect(meetsRequirement({ typeId: 'g_dragon', condition: 'sealed', grade: 7, isFake: false }, dragonSlot)).toBe(false)
  })

  it('wins when every slot is filled', () => {
    const collection = {}
    for (const s of GRAND_COLLECTION.slice(0, GRAND_COLLECTION.length - 1)) {
      collection[s.typeId] = inst({ typeId: s.typeId })
    }
    const last = GRAND_COLLECTION[GRAND_COLLECTION.length - 1]
    const item = inst({ uid: 'W', typeId: last.typeId, condition: 'sealed', grade: 10, authenticated: true })
    const s = baseState({ inventory: [item], collection })
    const res = enshrine(s, 'W')
    expect(res.ok).toBe(true)
    expect(res.state.won).toBe(true)
    expect(res.state.gameOver).toBe(true)
  })
})

describe('travel', () => {
  it('advances the day and charges airfare', () => {
    const s = baseState({ day: 1, cash: 5000, city: 'chicago' })
    const res = travel(s, 'nyc')
    expect(res.state.day).toBe(2)
    expect(res.state.city).toBe('nyc')
    expect(res.state.cash).toBeLessThan(5000)
  })

  it('blocks travel you cannot afford', () => {
    const s = baseState({ cash: 1, city: 'chicago' })
    const res = travel(s, 'la')
    expect(res.blocked).toBe(true)
    expect(res.state.city).toBe('chicago')
  })

  it('airfare grows with distance', () => {
    const near = airfare('nyc', 'boston')
    const far = airfare('nyc', 'la')
    expect(far).toBeGreaterThan(near)
  })
})

describe('perks & leveling', () => {
  it('choosePerk requires a pending level-up', () => {
    const s = baseState({ pendingPerks: 0 })
    expect(choosePerk(s, 'flyer').ok).toBe(false)
  })

  it('bigcase perk adds capacity', () => {
    const s = baseState({ pendingPerks: 1, capacity: 14 })
    const res = choosePerk(s, 'bigcase')
    expect(res.ok).toBe(true)
    expect(res.state.capacity).toBe(22)
  })
})

describe('netWorth & freeSpace', () => {
  it('freeSpace reflects capacity minus inventory', () => {
    const s = baseState({ capacity: 5, inventory: [inst(), inst()] })
    expect(freeSpace(s)).toBe(3)
  })

  it('netWorth includes cash, inventory and collection', () => {
    const s = baseState({ cash: 1000, inventory: [inst({ condition: 'complete', typeId: 'funko' })], collection: {} })
    expect(netWorth(s)).toBe(1000 + valueOf(inst({ typeId: 'funko' })))
  })
})
