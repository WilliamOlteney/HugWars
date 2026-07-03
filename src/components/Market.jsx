// The market: individual listings to buy/haggle/authenticate, plus auctions.
import { TYPE_BY_ID, GAME_CONFIG, freeSpace, valueOf } from '../game/logic.js'
import { AuthTag, ConditionTag, GradeTag, ItemFace, RarityTag, money } from './ui.jsx'

export function Market({ state, onBuy, onHaggle, onAuth, onBid }) {
  const { listings, auctions } = state.market
  return (
    <div className="market">
      {auctions.length > 0 && (
        <div className="auction-strip">
          <h3>🔨 Live Auctions</h3>
          <div className="card-grid">
            {auctions.map((a) => (
              <AuctionCard key={a.uid} state={state} auction={a} onBid={onBid} />
            ))}
          </div>
        </div>
      )}
      <h3>🛒 For Sale</h3>
      <div className="card-grid">
        {listings.map((l) => (
          <ListingCard key={l.uid} state={state} listing={l} onBuy={onBuy} onHaggle={onHaggle} onAuth={onAuth} />
        ))}
        {listings.length === 0 && <p className="empty">Nothing left worth buying here. Travel on.</p>}
      </div>
    </div>
  )
}

function dealTag(ask, value) {
  const ratio = ask / value
  if (ratio <= 0.8) return { label: 'STEAL', cls: 'deal-great' }
  if (ratio <= 0.95) return { label: 'Good deal', cls: 'deal-good' }
  if (ratio >= 1.2) return { label: 'Overpriced', cls: 'deal-bad' }
  return null
}

function ListingCard({ state, listing, onBuy, onHaggle, onAuth }) {
  const type = TYPE_BY_ID[listing.typeId]
  // Estimated guide value assumes the item is genuine (that's the risk).
  const value = valueOf({ ...listing, isFake: false, authenticated: false }, state.trends)
  const deal = dealTag(listing.askPrice, value)
  const known = listing.authenticated || listing.revealedFake
  const isFake = known && listing.isFake
  const full = freeSpace(state) <= 0
  return (
    <div className={`card ${isFake ? 'card-fake' : ''}`}>
      <div className="card-head">
        <ItemFace typeId={type.id} />
        <div className="card-titles">
          <span className="card-name">{type.name}</span>
          <div className="tag-row">
            <RarityTag rarity={type.rarity} />
            <ConditionTag condition={listing.condition} />
            <GradeTag grade={listing.grade} />
            <AuthTag instance={listing} />
          </div>
        </div>
      </div>
      <div className="card-prices">
        <div className="ask">
          <span className="ask-label">Asking</span>
          <span className="ask-value">{money(listing.askPrice)}</span>
        </div>
        <div className="est">
          <span className="est-label">Guide value</span>
          <span className="est-value">{money(value)}</span>
        </div>
        {deal && <span className={`deal ${deal.cls}`}>{deal.label}</span>}
      </div>
      <div className="card-actions">
        <button className="btn btn-buy" disabled={full || isFake} onClick={() => onBuy(listing.uid)}>
          Buy
        </button>
        <button className="btn" disabled={full || isFake} onClick={() => onHaggle(listing.uid)}>
          Haggle
        </button>
        {!known && (
          <button
            className="btn btn-ghost"
            disabled={state.cash < GAME_CONFIG.authFee}
            title={`Authenticate for ${money(GAME_CONFIG.authFee)}`}
            onClick={() => onAuth(listing.uid)}
          >
            🔎 {money(GAME_CONFIG.authFee)}
          </button>
        )}
      </div>
      {full && <div className="card-note">Case full</div>}
    </div>
  )
}

function AuctionCard({ state, auction, onBid }) {
  const type = TYPE_BY_ID[auction.typeId]
  const value = valueOf({ ...auction, isFake: false, authenticated: false }, state.trends)
  const full = freeSpace(state) <= 0
  return (
    <div className="card card-auction">
      <div className="card-head">
        <ItemFace typeId={type.id} />
        <div className="card-titles">
          <span className="card-name">{type.name}</span>
          <div className="tag-row">
            <RarityTag rarity={type.rarity} />
            <ConditionTag condition={auction.condition} />
          </div>
        </div>
      </div>
      <div className="card-prices">
        <div className="est">
          <span className="est-label">Guide value</span>
          <span className="est-value">{money(value)}</span>
        </div>
        <div className="ask">
          <span className="ask-label">Opening bid</span>
          <span className="ask-value">{money(auction.startBid)}</span>
        </div>
      </div>
      <div className="card-actions">
        <button className="btn btn-bid" disabled={full} onClick={() => onBid(auction.uid)}>
          🔨 Place Bid
        </button>
      </div>
      {full && <div className="card-note">Case full</div>}
    </div>
  )
}
