// The Grand Collection tracker — the win condition. One slot per grail.
import { CONDITION_BY_ID, GRAND_COLLECTION, TYPE_BY_ID, collectionProgress } from '../game/logic.js'
import { GradeTag, ItemFace } from './ui.jsx'

export function Collection({ state }) {
  const prog = collectionProgress(state)
  const pct = Math.round((prog.filled / prog.total) * 100)
  return (
    <div className="collection">
      <h3>🏛️ The Grand Collection</h3>
      <p className="collection-blurb">
        Enshrine one of every legendary grail — in the required condition — to win the game.
      </p>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
        <span className="progress-label">
          {prog.filled} / {prog.total} grails
        </span>
      </div>
      <div className="collection-grid">
        {GRAND_COLLECTION.map((slot) => {
          const type = TYPE_BY_ID[slot.typeId]
          const owned = state.collection[slot.typeId]
          return (
            <div key={slot.typeId} className={`slot ${owned ? 'slot-filled' : ''}`}>
              <div className="slot-face">
                <ItemFace typeId={type.id} size="2rem" />
              </div>
              <div className="slot-body">
                <span className="slot-name">{type.name}</span>
                {owned ? (
                  <span className="slot-status filled">
                    ✓ Enshrined · {CONDITION_BY_ID[owned.condition].name}
                    {owned.grade != null && <GradeTag grade={owned.grade} />}
                  </span>
                ) : (
                  <span className="slot-status">
                    Needs {CONDITION_BY_ID[slot.minCondition].name}+
                    {slot.minGrade != null ? `, graded ${slot.minGrade}+` : ''}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
