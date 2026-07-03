import { useMemo, useReducer, useState } from 'react'
import {
  GAME_CONFIG,
  ITEMS,
  LOCATIONS,
  buy,
  createInitialState,
  deposit,
  finalScore,
  freeSpace,
  netWorth,
  payLoan,
  scoreRank,
  sell,
  totalUnits,
  travel,
  withdraw,
} from './game/logic.js'

const money = (n) => `$${Math.round(n).toLocaleString()}`
const itemById = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
const locById = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]))

// --- Reducer ---------------------------------------------------------------

function reducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return createInitialState()
    case 'MESSAGE':
      return state
    case 'APPLY': {
      // action.result is the { ok, state, error } shape from logic helpers.
      if (!action.result.ok) return state
      return action.result.state
    }
    case 'TRAVEL': {
      const { state: next, messages } = travel(state, action.locationId)
      const log = messages.length ? [...next.log, ...messages] : next.log
      return { ...next, log }
    }
    case 'LOG':
      return { ...state, log: [...state.log, action.message] }
    default:
      return state
  }
}

// --- App -------------------------------------------------------------------

export default function App() {
  const [started, setStarted] = useState(false)
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState)
  const [flash, setFlash] = useState(null)

  const notify = (msg) => {
    setFlash(msg)
    window.clearTimeout(notify._t)
    notify._t = window.setTimeout(() => setFlash(null), 2600)
  }

  const run = (result, successMsg) => {
    if (!result.ok) {
      notify(result.error)
      return
    }
    dispatch({ type: 'APPLY', result })
    if (successMsg) dispatch({ type: 'LOG', message: successMsg })
  }

  const worth = useMemo(() => netWorth(state), [state])

  if (!started) {
    return <TitleScreen onStart={() => setStarted(true)} />
  }

  if (state.gameOver) {
    return (
      <GameOver
        state={state}
        onRestart={() => {
          dispatch({ type: 'RESET' })
          setStarted(true)
        }}
      />
    )
  }

  return (
    <div className="app">
      <Header state={state} worth={worth} />
      {flash && <div className="flash">{flash}</div>}

      <div className="grid">
        <div className="col">
          <MarketPanel state={state} onBuy={run} onSell={run} notify={notify} />
        </div>
        <div className="col">
          <TravelPanel state={state} dispatch={dispatch} />
          <BankPanel state={state} onAction={run} notify={notify} />
          <LogPanel log={state.log} />
        </div>
      </div>
      <footer className="footer">
        Toy Wars — a collectible-arbitrage homage to the classic <em>Drug Wars</em>. All flips, no felonies.
      </footer>
    </div>
  )
}

// --- Title -----------------------------------------------------------------

function TitleScreen({ onStart }) {
  return (
    <div className="title-screen">
      <div className="title-card">
        <div className="title-emoji">🧸💰🃏</div>
        <h1>TOY WARS</h1>
        <p className="tagline">Collectible Arbitrage</p>
        <div className="briefing">
          <p>
            Uncle Sal fronted you <strong>{money(GAME_CONFIG.startingCash)}</strong> in cash and stuck you
            with a <strong>{money(GAME_CONFIG.startingDebt)}</strong> loan at{' '}
            <strong>{Math.round(GAME_CONFIG.loanInterestRate * 100)}% daily interest</strong>.
          </p>
          <p>
            You have <strong>{GAME_CONFIG.totalDays} days</strong> to travel between markets, buy toys low,
            sell them high, and pay Sal back. Whatever you have left is your score.
          </p>
          <ul>
            <li>🔥 Prices spike and crash — a viral toy can 5× overnight.</li>
            <li>🚨 Customs sweeps, muggings and lucky finds happen on the road.</li>
            <li>🏦 Bank your cash to earn interest and keep it safe from muggers.</li>
          </ul>
        </div>
        <button className="btn btn-big" onClick={onStart}>
          Start Flipping ▸
        </button>
      </div>
    </div>
  )
}

// --- Header ----------------------------------------------------------------

function Header({ state, worth }) {
  const loc = locById[state.location]
  const used = totalUnits(state.inventory)
  return (
    <header className="header">
      <div className="header-title">
        <span className="logo">🧸 TOY WARS</span>
      </div>
      <div className="stats">
        <Stat label="Day" value={`${state.day} / ${GAME_CONFIG.totalDays}`} />
        <Stat label="Location" value={`${loc.emoji} ${loc.name}`} />
        <Stat label="Cash" value={money(state.cash)} accent="green" />
        <Stat label="Bank" value={money(state.bank)} />
        <Stat label="Debt" value={money(state.debt)} accent="red" />
        <Stat label="Case" value={`${used} / ${state.capacity}`} />
        <Stat label="Net Worth" value={money(worth)} accent={worth >= 0 ? 'green' : 'red'} />
      </div>
    </header>
  )
}

function Stat({ label, value, accent }) {
  return (
    <div className={`stat ${accent ? `stat-${accent}` : ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  )
}

// --- Market ----------------------------------------------------------------

function MarketPanel({ state, onBuy, onSell, notify }) {
  const [qty, setQty] = useState({})

  const setQ = (id, v) => setQty((q) => ({ ...q, [id]: v }))
  const getQ = (id) => {
    const raw = parseInt(qty[id], 10)
    return Number.isFinite(raw) && raw > 0 ? raw : 1
  }

  const rows = ITEMS.map((item) => {
    const price = state.market.prices[item.id]
    const owned = state.inventory[item.id] ?? 0
    const available = price != null
    return { item, price, owned, available }
  })

  const maxBuy = (price) => {
    if (!price) return 0
    return Math.min(Math.floor(state.cash / price), freeSpace(state))
  }

  return (
    <section className="panel">
      <h2>🛒 Market · {locById[state.location].name}</h2>
      {state.market.events.length > 0 && (
        <div className="market-events">
          {state.market.events.map((e, i) => (
            <div key={i} className="market-event">
              {e}
            </div>
          ))}
        </div>
      )}
      <table className="market-table">
        <thead>
          <tr>
            <th>Toy</th>
            <th className="num">Price</th>
            <th className="num">Owned</th>
            <th className="qty-col">Qty</th>
            <th className="action-col"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ item, price, owned, available }) => (
            <tr key={item.id} className={available ? '' : 'unavailable'}>
              <td>
                <span className="item-emoji">{item.emoji}</span> {item.name}
              </td>
              <td className="num">{available ? money(price) : '—'}</td>
              <td className="num">{owned || '—'}</td>
              <td className="qty-col">
                <input
                  type="number"
                  min="1"
                  value={qty[item.id] ?? ''}
                  placeholder="1"
                  onChange={(e) => setQ(item.id, e.target.value)}
                  disabled={!available && owned === 0}
                />
              </td>
              <td className="action-col">
                <button
                  className="btn btn-buy"
                  disabled={!available}
                  onClick={() => {
                    const n = getQ(item.id)
                    onBuy(buy(state, item.id, n), `Bought ${n} ${item.name} for ${money(price * n)}.`)
                  }}
                >
                  Buy
                </button>
                <button
                  className="btn btn-sell"
                  disabled={owned === 0 || !available}
                  onClick={() => {
                    const n = getQ(item.id)
                    onSell(sell(state, item.id, n), `Sold ${n} ${item.name} for ${money(price * n)}.`)
                  }}
                >
                  Sell
                </button>
                <button
                  className="btn btn-ghost"
                  disabled={!available || maxBuy(price) === 0}
                  title="Buy as many as you can afford / fit"
                  onClick={() => {
                    const n = maxBuy(price)
                    if (n <= 0) return notify('No room or no cash.')
                    onBuy(buy(state, item.id, n), `Bought ${n} ${item.name} for ${money(price * n)}.`)
                  }}
                >
                  Max
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

// --- Travel ----------------------------------------------------------------

function TravelPanel({ state, dispatch }) {
  return (
    <section className="panel">
      <h2>✈️ Travel <span className="hint">(costs 1 day)</span></h2>
      <div className="travel-grid">
        {LOCATIONS.map((loc) => {
          const here = loc.id === state.location
          return (
            <button
              key={loc.id}
              className={`travel-btn ${here ? 'here' : ''}`}
              disabled={here}
              onClick={() => dispatch({ type: 'TRAVEL', locationId: loc.id })}
            >
              <span className="travel-emoji">{loc.emoji}</span>
              <span>{loc.name}</span>
              {here && <span className="badge">You are here</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}

// --- Bank / Loan -----------------------------------------------------------

function BankPanel({ state, onAction, notify }) {
  const [amt, setAmt] = useState('')
  const value = () => {
    const n = parseInt(amt, 10)
    return Number.isFinite(n) && n > 0 ? n : 0
  }

  const act = (fn, label) => {
    const n = value()
    if (n <= 0) return notify('Enter an amount first.')
    onAction(fn(state, n), label(n))
    setAmt('')
  }

  return (
    <section className="panel">
      <h2>🏦 Bank & Loan Shark</h2>
      <p className="bank-note">
        Debt grows {Math.round(GAME_CONFIG.loanInterestRate * 100)}%/day · Bank earns{' '}
        {Math.round(GAME_CONFIG.bankInterestRate * 100)}%/day
      </p>
      <div className="bank-controls">
        <input
          type="number"
          min="1"
          placeholder="Amount ($)"
          value={amt}
          onChange={(e) => setAmt(e.target.value)}
        />
        <div className="bank-actions">
          <button className="btn" onClick={() => act(deposit, (n) => `Deposited ${money(n)} in the bank.`)}>
            Deposit
          </button>
          <button className="btn" onClick={() => act(withdraw, (n) => `Withdrew ${money(n)} from the bank.`)}>
            Withdraw
          </button>
          <button
            className="btn btn-pay"
            onClick={() => act(payLoan, (n) => `Paid ${money(n)} toward your debt.`)}
          >
            Pay Sal
          </button>
        </div>
      </div>
      <div className="bank-quick">
        <button
          className="btn btn-ghost btn-sm"
          disabled={state.debt <= 0}
          onClick={() => {
            const n = Math.min(state.cash, state.debt)
            if (n <= 0) return notify('No cash to pay with.')
            onAction(payLoan(state, n), `Paid ${money(n)} toward your debt.`)
          }}
        >
          Pay max debt
        </button>
      </div>
    </section>
  )
}

// --- Log -------------------------------------------------------------------

function LogPanel({ log }) {
  const recent = log.slice(-8).reverse()
  return (
    <section className="panel log-panel">
      <h2>📜 News & Ledger</h2>
      <ul className="log">
        {recent.map((entry, i) => (
          <li key={log.length - i}>{entry}</li>
        ))}
      </ul>
    </section>
  )
}

// --- Game Over -------------------------------------------------------------

function GameOver({ state, onRestart }) {
  const score = finalScore(state)
  const rank = scoreRank(score)
  const paidOff = state.debt <= 0
  return (
    <div className="title-screen">
      <div className="title-card">
        <div className="title-emoji">{rank.emoji}</div>
        <h1>Game Over</h1>
        <p className="tagline">30 days are up</p>
        <div className="score-summary">
          <div className="score-row">
            <span>Cash on hand</span>
            <span>{money(state.cash)}</span>
          </div>
          <div className="score-row">
            <span>Banked</span>
            <span>{money(state.bank)}</span>
          </div>
          <div className="score-row">
            <span>Outstanding debt</span>
            <span className="neg">-{money(state.debt)}</span>
          </div>
          <div className="score-row">
            <span>Inventory value</span>
            <span>{money(score - state.cash - state.bank + state.debt)}</span>
          </div>
          <div className="score-row total">
            <span>Final net worth</span>
            <span className={score >= 0 ? 'pos' : 'neg'}>{money(score)}</span>
          </div>
        </div>
        <p className="rank">
          Rank: <strong>{rank.title}</strong>
        </p>
        {!paidOff && <p className="warn">Uncle Sal is still owed {money(state.debt)}. He'll remember that.</p>}
        <button className="btn btn-big" onClick={onRestart}>
          Play Again ▸
        </button>
      </div>
    </div>
  )
}
