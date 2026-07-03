import { describe, expect, it, vi } from 'vitest'
import {
  buy,
  createInitialState,
  deposit,
  netWorth,
  payLoan,
  sell,
  totalUnits,
  travel,
  withdraw,
} from './logic.js'
import { GAME_CONFIG } from './data.js'

function stateWith(overrides) {
  return { ...createInitialState(), ...overrides }
}

describe('buy', () => {
  it('deducts cash and adds inventory', () => {
    const s = stateWith({ cash: 1000, market: { prices: { funko: 100 }, events: [] }, inventory: {} })
    const res = buy(s, 'funko', 3)
    expect(res.ok).toBe(true)
    expect(res.state.cash).toBe(700)
    expect(res.state.inventory.funko).toBe(3)
  })

  it('rejects when unaffordable', () => {
    const s = stateWith({ cash: 50, market: { prices: { funko: 100 }, events: [] }, inventory: {} })
    expect(buy(s, 'funko', 1).ok).toBe(false)
  })

  it('rejects when over capacity', () => {
    const s = stateWith({
      cash: 100000,
      capacity: 5,
      market: { prices: { funko: 1 }, events: [] },
      inventory: {},
    })
    expect(buy(s, 'funko', 6).ok).toBe(false)
  })

  it('does not mutate the input state', () => {
    const s = stateWith({ cash: 1000, market: { prices: { funko: 100 }, events: [] }, inventory: {} })
    buy(s, 'funko', 3)
    expect(s.cash).toBe(1000)
    expect(s.inventory.funko).toBeUndefined()
  })
})

describe('sell', () => {
  it('adds cash and removes inventory', () => {
    const s = stateWith({ cash: 0, market: { prices: { funko: 100 }, events: [] }, inventory: { funko: 4 } })
    const res = sell(s, 'funko', 2)
    expect(res.ok).toBe(true)
    expect(res.state.cash).toBe(200)
    expect(res.state.inventory.funko).toBe(2)
  })

  it('removes the key when selling all', () => {
    const s = stateWith({ cash: 0, market: { prices: { funko: 100 }, events: [] }, inventory: { funko: 2 } })
    const res = sell(s, 'funko', 2)
    expect(res.state.inventory.funko).toBeUndefined()
  })

  it('rejects selling more than owned', () => {
    const s = stateWith({ market: { prices: { funko: 100 }, events: [] }, inventory: { funko: 1 } })
    expect(sell(s, 'funko', 2).ok).toBe(false)
  })
})

describe('bank & loan', () => {
  it('deposits and withdraws', () => {
    let s = stateWith({ cash: 500, bank: 0 })
    s = deposit(s, 200).state
    expect(s.cash).toBe(300)
    expect(s.bank).toBe(200)
    s = withdraw(s, 100).state
    expect(s.cash).toBe(400)
    expect(s.bank).toBe(100)
  })

  it('pays down debt', () => {
    const s = stateWith({ cash: 1000, debt: 5000 })
    const res = payLoan(s, 400)
    expect(res.state.debt).toBe(4600)
    expect(res.state.cash).toBe(600)
  })

  it('rejects overpaying the loan', () => {
    const s = stateWith({ cash: 10000, debt: 500 })
    expect(payLoan(s, 600).ok).toBe(false)
  })
})

describe('netWorth', () => {
  it('includes inventory value and subtracts debt', () => {
    const s = stateWith({
      cash: 1000,
      bank: 500,
      debt: 2000,
      market: { prices: { funko: 100 }, events: [] },
      inventory: { funko: 5 },
    })
    // 1000 + 500 + (100*5) - 2000 = 0
    expect(netWorth(s)).toBe(0)
  })
})

describe('travel', () => {
  it('advances the day and accrues loan interest', () => {
    const s = stateWith({ day: 1, debt: 1000, location: 'flea' })
    const { state } = travel(s, 'comiccon')
    expect(state.day).toBe(2)
    expect(state.location).toBe('comiccon')
    expect(state.debt).toBe(Math.round(1000 * (1 + GAME_CONFIG.loanInterestRate)))
  })

  it('does not advance the day when staying put', () => {
    const s = stateWith({ day: 3, location: 'flea' })
    const { state, noDay } = travel(s, 'flea')
    expect(noDay).toBe(true)
    expect(state.day).toBe(3)
  })

  it('ends the game after the final day', () => {
    const s = stateWith({ day: GAME_CONFIG.totalDays, location: 'flea' })
    const { state } = travel(s, 'comiccon')
    expect(state.gameOver).toBe(true)
  })
})

describe('totalUnits', () => {
  it('sums inventory quantities', () => {
    expect(totalUnits({ a: 2, b: 3 })).toBe(5)
    expect(totalUnits({})).toBe(0)
  })
})
