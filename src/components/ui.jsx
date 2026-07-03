// Small shared UI bits used across panels.
import {
  CONDITION_BY_ID,
  GRAND_COLLECTION,
  TYPE_BY_ID,
  collectionProgress,
  freeSpace,
  netWorth,
} from '../game/logic.js'
import { CITY_BY_ID } from '../game/data.js'
import { RARITY } from '../game/data.js'

export const money = (n) => `$${Math.round(n).toLocaleString()}`

export function RarityTag({ rarity }) {
  const r = RARITY[rarity]
  return (
    <span className="tag" style={{ color: r.color, borderColor: r.color }}>
      {r.name}
    </span>
  )
}

export function ConditionTag({ condition }) {
  const c = CONDITION_BY_ID[condition]
  return <span className="tag tag-cond" title={c.name}>{c.short}</span>
}

export function GradeTag({ grade }) {
  if (grade == null) return null
  return <span className="tag tag-grade">◈ {grade.toFixed(1)}</span>
}

// Badges describing an owned/market instance's authenticity state.
export function AuthTag({ instance }) {
  if (instance.authenticated && instance.isFake) return <span className="tag tag-fake">FAKE</span>
  if (instance.revealedFake) return <span className="tag tag-fake">FAKE?</span>
  if (instance.authenticated) return <span className="tag tag-auth">✓ Real</span>
  return null
}

export function ItemFace({ typeId, size = '1.6rem' }) {
  const type = TYPE_BY_ID[typeId]
  return (
    <span className="item-face" style={{ fontSize: size }} aria-hidden>
      {type.emoji}
    </span>
  )
}

export function Header({ state }) {
  const city = CITY_BY_ID[state.city]
  const prog = collectionProgress(state)
  return (
    <header className="header">
      <div className="header-title">
        <span className="logo">🧸 HUGWARS</span>
        <span className="logo-sub">Grand Collection</span>
      </div>
      <div className="stats">
        <Stat label="Day" value={state.day} />
        <Stat label="City" value={`${city.emoji} ${city.name}`} />
        <Stat label="Cash" value={money(state.cash)} accent="green" />
        <Stat label="Case" value={`${state.inventory.length} / ${state.capacity}`} accent={freeSpace(state) === 0 ? 'red' : undefined} />
        <Stat label="Net Worth" value={money(netWorth(state))} />
        <Stat label="Collection" value={`${prog.filled} / ${prog.total}`} accent="amber" />
        <Stat label="Level" value={state.level} accent={state.pendingPerks > 0 ? 'amber' : undefined} />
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

export { GRAND_COLLECTION }
