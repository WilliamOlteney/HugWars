// Right-hand rail: level/perks, hype news feed, travel, and the activity log.
import { CITIES, PERK_BY_ID, airfare } from '../game/logic.js'
import { money } from './ui.jsx'

export function Sidebar({ state, onTravel, onOpenPerks, onRetire }) {
  const xpPct = Math.min(100, Math.round((state.xp / state.xpToNext) * 100))
  return (
    <aside className="sidebar">
      <section className="panel">
        <div className="level-head">
          <h3>⭐ Level {state.level}</h3>
          {state.pendingPerks > 0 && (
            <button className="btn btn-perk-alert" onClick={onOpenPerks}>
              Choose perk ({state.pendingPerks})
            </button>
          )}
        </div>
        <div className="xp-bar">
          <div className="xp-fill" style={{ width: `${xpPct}%` }} />
          <span className="xp-label">
            {state.xp} / {state.xpToNext} XP
          </span>
        </div>
        {state.perks.length > 0 && (
          <div className="perk-row">
            {state.perks.map((id) => (
              <span key={id} className="perk-chip" title={PERK_BY_ID[id].desc}>
                {PERK_BY_ID[id].emoji} {PERK_BY_ID[id].name}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h3>🗞️ Hype Radar</h3>
        {state.trends.length === 0 ? (
          <p className="empty small">The market is quiet… for now.</p>
        ) : (
          <ul className="trend-list">
            {state.trends.map((t) => (
              <li key={t.id} className={`trend ${t.phase} ${t.dir > 0 ? 'up' : 'down'}`}>
                <span className="trend-badge">
                  {t.phase === 'incoming' ? '⏳ Incoming' : t.dir > 0 ? '📈 Hot' : '📉 Cooling'}
                </span>
                <span className="trend-text">{t.headline}</span>
                <span className="trend-meta">
                  {t.category} · {t.phase === 'incoming' ? `in ${t.daysLeft}d` : `${t.daysLeft}d left`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h3>✈️ Fly To <span className="hint">(1 day)</span></h3>
        <div className="travel-list">
          {CITIES.map((c) => {
            const here = c.id === state.city
            const fare = here ? 0 : airfare(state.city, c.id, state)
            const cant = !here && fare > state.cash
            return (
              <button
                key={c.id}
                className={`travel-row ${here ? 'here' : ''}`}
                disabled={here || cant}
                onClick={() => onTravel(c.id)}
              >
                <span className="travel-city">
                  {c.emoji} {c.name}
                </span>
                {here ? (
                  <span className="travel-here">HERE</span>
                ) : (
                  <span className={`travel-fare ${cant ? 'cant' : ''}`}>{money(fare)}</span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h3>📜 Log</h3>
        <ul className="log">
          {state.log.slice(-7).reverse().map((entry, i) => (
            <li key={state.log.length - i}>{entry}</li>
          ))}
        </ul>
        <button className="btn btn-ghost btn-retire" onClick={onRetire}>
          🏳️ Retire &amp; tally score
        </button>
      </section>
    </aside>
  )
}
