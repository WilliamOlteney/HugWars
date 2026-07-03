// Interactive modals: haggling, auction bidding, and level-up perk choice.
import { useState } from 'react'
import {
  PERK_BY_ID,
  TYPE_BY_ID,
  availablePerks,
  valueOf,
} from '../game/logic.js'
import { ConditionTag, ItemFace, RarityTag, money } from './ui.jsx'

function Backdrop({ children, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

// --- Haggle ----------------------------------------------------------------

export function HaggleModal({ state, listing, onOffer, onBuyAt, onClose }) {
  const [offer, setOffer] = useState(Math.round(listing.askPrice * 0.8))
  const [result, setResult] = useState(null)
  const type = TYPE_BY_ID[listing.typeId]

  const submit = () => {
    const n = parseInt(offer, 10)
    const res = onOffer(listing.uid, n)
    if (res) setResult(res)
  }

  const accepted = result?.result === 'accepted' || result?.result === 'walked'

  return (
    <Backdrop onClose={onClose}>
      <div className="modal-head">
        <ItemFace typeId={type.id} />
        <div>
          <h3>Haggle · {type.name}</h3>
          <div className="tag-row">
            <RarityTag rarity={type.rarity} />
            <ConditionTag condition={listing.condition} />
          </div>
        </div>
      </div>
      <p className="modal-line">
        Seller is asking <strong>{money(listing.askPrice)}</strong>. Lowball too hard and they may walk.
      </p>
      {!accepted && (
        <div className="modal-controls">
          <input
            type="number"
            value={offer}
            min="1"
            onChange={(e) => setOffer(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
          <button className="btn btn-buy" onClick={submit}>
            Offer {money(parseInt(offer, 10) || 0)}
          </button>
        </div>
      )}
      {result && <p className={`modal-result ${result.result}`}>{result.messages?.[0]}</p>}
      {result?.result === 'countered' && (
        <button
          className="btn btn-buy full"
          onClick={() => {
            onBuyAt(listing.uid)
            onClose()
          }}
        >
          Accept counter · {money(listing.askPrice)}
        </button>
      )}
      <button className="btn btn-ghost full" onClick={onClose}>
        {accepted ? 'Done' : 'Walk away'}
      </button>
    </Backdrop>
  )
}

// --- Auction ---------------------------------------------------------------

export function AuctionModal({ state, auction, onBid, onClose }) {
  const type = TYPE_BY_ID[auction.typeId]
  const value = valueOf({ ...auction, isFake: false, authenticated: false }, state.trends)
  const [bid, setBid] = useState(auction.startBid)
  const [result, setResult] = useState(null)

  const submit = () => {
    const n = parseInt(bid, 10)
    const res = onBid(auction.uid, n)
    if (res) setResult(res)
  }
  const done = result && result.result

  return (
    <Backdrop onClose={onClose}>
      <div className="modal-head">
        <ItemFace typeId={type.id} />
        <div>
          <h3>🔨 Auction · {type.name}</h3>
          <div className="tag-row">
            <RarityTag rarity={type.rarity} />
            <ConditionTag condition={auction.condition} />
          </div>
        </div>
      </div>
      <p className="modal-line">
        Guide value <strong>{money(value)}</strong> · opens at <strong>{money(auction.startBid)}</strong>. Rival bidders
        lurk — bid high enough to beat them, but every dollar over is yours to lose.
      </p>
      {!done && (
        <div className="modal-controls">
          <input
            type="number"
            value={bid}
            min={auction.startBid}
            onChange={(e) => setBid(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
          <button className="btn btn-bid" onClick={submit}>
            Bid {money(parseInt(bid, 10) || 0)}
          </button>
        </div>
      )}
      {result && <p className={`modal-result ${result.result}`}>{result.messages?.[0]}</p>}
      <button className="btn btn-ghost full" onClick={onClose}>
        {done ? 'Done' : 'Leave auction'}
      </button>
    </Backdrop>
  )
}

// --- Level up --------------------------------------------------------------

export function LevelUpModal({ state, onChoose, onClose }) {
  const options = availablePerks(state)
  return (
    <Backdrop onClose={state.pendingPerks > 0 ? undefined : onClose}>
      <h3>⭐ Level {state.level} — Choose a Perk</h3>
      <p className="modal-line">{state.pendingPerks} perk pick(s) available.</p>
      <div className="perk-grid">
        {options.map((id) => {
          const p = PERK_BY_ID[id]
          return (
            <button key={id} className="perk-card" onClick={() => onChoose(id)}>
              <span className="perk-emoji">{p.emoji}</span>
              <span className="perk-name">{p.name}</span>
              <span className="perk-desc">{p.desc}</span>
            </button>
          )
        })}
        {options.length === 0 && <p className="empty">You've unlocked every perk. Legend.</p>}
      </div>
      {state.pendingPerks === 0 && (
        <button className="btn btn-ghost full" onClick={onClose}>
          Close
        </button>
      )}
    </Backdrop>
  )
}
