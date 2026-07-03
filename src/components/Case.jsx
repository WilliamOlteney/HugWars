// Your collection case: owned items with sell/grade/restore/enshrine actions,
// plus items currently out at the grading service.
import {
  GRAND_COLLECTION,
  TYPE_BY_ID,
  canRestore,
  gradingFeeFor,
  quoteSell,
  restoreCost,
  valueOf,
} from '../game/logic.js'
import { AuthTag, ConditionTag, GradeTag, ItemFace, RarityTag, money } from './ui.jsx'

export function Case({ state, onSell, onGrade, onRestore, onEnshrine }) {
  const filledSlots = new Set(Object.keys(state.collection))
  return (
    <div className="case">
      {state.grading.length > 0 && (
        <div className="grading-strip">
          <h3>📮 At the Grader</h3>
          <div className="grading-list">
            {state.grading.map((g, i) => (
              <div key={i} className="grading-chip">
                <ItemFace typeId={g.instance.typeId} size="1.1rem" /> {TYPE_BY_ID[g.instance.typeId].name}
                <span className="grading-day">back day {g.returnDay}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <h3>🗃️ Your Case ({state.inventory.length}/{state.capacity})</h3>
      {state.inventory.length === 0 ? (
        <p className="empty">Your case is empty. Hit the market and start hunting.</p>
      ) : (
        <div className="card-grid">
          {state.inventory.map((item) => (
            <CaseCard
              key={item.uid}
              state={state}
              item={item}
              slotFilled={filledSlots.has(item.typeId)}
              onSell={onSell}
              onGrade={onGrade}
              onRestore={onRestore}
              onEnshrine={onEnshrine}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CaseCard({ state, item, slotFilled, onSell, onGrade, onRestore, onEnshrine }) {
  const type = TYPE_BY_ID[item.typeId]
  const value = valueOf(item, state.trends)
  const quote = quoteSell(state, item.uid)
  const isGrail = type.rarity === 'grail'
  const slot = GRAND_COLLECTION.find((s) => s.typeId === item.typeId)
  const restorable = canRestore(item)
  const knownFake = item.authenticated && item.isFake
  return (
    <div className={`card ${knownFake ? 'card-fake' : ''} ${isGrail ? 'card-grail' : ''}`}>
      <div className="card-head">
        <ItemFace typeId={type.id} />
        <div className="card-titles">
          <span className="card-name">{type.name}</span>
          <div className="tag-row">
            <RarityTag rarity={type.rarity} />
            <ConditionTag condition={item.condition} />
            <GradeTag grade={item.grade} />
            <AuthTag instance={item} />
          </div>
        </div>
      </div>
      <div className="card-prices">
        <div className="est">
          <span className="est-label">Est. value</span>
          <span className="est-value">{money(value)}</span>
        </div>
        {quote && (
          <div className="ask">
            <span className="ask-label">Sell now</span>
            <span className="ask-value">{money(quote.price)}</span>
          </div>
        )}
      </div>
      <div className="card-actions wrap">
        <button className="btn btn-sell" onClick={() => onSell(item.uid)}>
          Sell
        </button>
        {item.grade == null && (
          <button
            className="btn"
            disabled={state.cash < gradingFeeFor(state)}
            title={`Grade for ${money(gradingFeeFor(state))}`}
            onClick={() => onGrade(item.uid)}
          >
            💎 Grade
          </button>
        )}
        {restorable && (
          <button
            className="btn"
            disabled={state.cash < restoreCost(state, item)}
            title={`Restore for ${money(restoreCost(state, item))}`}
            onClick={() => onRestore(item.uid)}
          >
            🔧 Restore
          </button>
        )}
        {isGrail && !slotFilled && (
          <button className="btn btn-enshrine" onClick={() => onEnshrine(item.uid)}>
            🏛️ Enshrine
          </button>
        )}
      </div>
      {isGrail && slot && <div className="card-note">Needs: {reqText(slot)}</div>}
    </div>
  )
}

function reqText(slot) {
  const cond = { poor: 'Poor', good: 'Good', complete: 'Complete', boxed: 'Boxed', sealed: 'Sealed' }[slot.minCondition]
  return slot.minGrade != null ? `${cond}+, graded ${slot.minGrade}+` : `${cond}+`
}
