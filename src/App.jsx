import { useCallback, useEffect, useState } from 'react'
import {
  authenticateListing,
  bidAuction,
  buyListing,
  choosePerk,
  createInitialState,
  enshrine,
  makeOffer,
  restore,
  retire,
  sellInstance,
  sendToGrading,
  travel,
} from './game/logic.js'
import { Header } from './components/ui.jsx'
import { Market } from './components/Market.jsx'
import { Case } from './components/Case.jsx'
import { Collection } from './components/Collection.jsx'
import { Sidebar } from './components/Sidebar.jsx'
import { AuctionModal, HaggleModal, LevelUpModal } from './components/Modals.jsx'
import { GameOverScreen, TitleScreen } from './components/Screens.jsx'

const TABS = [
  { id: 'market', label: '🛒 Market' },
  { id: 'case', label: '🗃️ My Case' },
  { id: 'collection', label: '🏛️ Collection' },
]

export default function App() {
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(createInitialState)
  const [tab, setTab] = useState('market')
  const [flash, setFlash] = useState(null)
  const [modal, setModal] = useState(null) // { kind, uid }

  const notify = useCallback((msg, tone = 'info') => {
    setFlash({ msg, tone })
  }, [])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 2800)
    return () => clearTimeout(t)
  }, [flash])

  const log = (messages) => {
    if (!messages || messages.length === 0) return
    setState((s) => ({ ...s, log: [...s.log, ...messages] }))
  }

  // Apply a { ok, state, message?, messages? } result from an engine action.
  const apply = (result) => {
    if (!result) return result
    if (!result.ok) {
      notify(result.error, 'error')
      return result
    }
    const msgs = result.messages ?? (result.message ? [result.message] : [])
    setState({ ...result.state, log: [...result.state.log, ...msgs] })
    if (msgs.length) notify(msgs[0], 'info')
    return result
  }

  // Pop the level-up chooser automatically when perks are pending.
  useEffect(() => {
    if (started && state.pendingPerks > 0 && !modal) setModal({ kind: 'perks' })
  }, [started, state.pendingPerks, modal])

  if (!started) return <TitleScreen onStart={() => setStarted(true)} />
  if (state.gameOver) {
    return (
      <GameOverScreen
        state={state}
        onRestart={() => {
          setState(createInitialState())
          setTab('market')
          setModal(null)
          setStarted(true)
        }}
      />
    )
  }

  // --- Action handlers -----------------------------------------------------
  const onTravel = (cityId) => {
    const res = travel(state, cityId)
    if (res.noDay || res.blocked) {
      notify(res.messages[0], res.blocked ? 'error' : 'info')
      return
    }
    setState({ ...res.state, log: [...res.state.log, ...res.messages] })
    notify(res.messages[0], 'info')
    setTab('market')
  }

  const onBuy = (uid) => apply(buyListing(state, uid))
  const onAuth = (uid) => apply(authenticateListing(state, uid))
  const onSell = (uid) => apply(sellInstance(state, uid))
  const onGrade = (uid) => apply(sendToGrading(state, uid))
  const onRestore = (uid) => apply(restore(state, uid))
  const onEnshrine = (uid) => apply(enshrine(state, uid))
  const onChoose = (perkId) => apply(choosePerk(state, perkId))
  const onRetire = () => {
    if (window.confirm('Retire now and tally your final score?')) setState(retire(state))
  }

  // Haggle returns a result AND mutates state; we surface the result to the modal.
  const onOffer = (uid, amount) => {
    const res = makeOffer(state, uid, amount)
    if (!res.ok) {
      notify(res.error, 'error')
      return null
    }
    setState({ ...res.state, log: [...res.state.log, ...(res.messages ?? [])] })
    return res
  }
  const onBuyCounter = (uid) => apply(buyListing(state, uid))

  const onBid = (uid, amount) => {
    const res = bidAuction(state, uid, amount)
    if (!res.ok) {
      notify(res.error, 'error')
      return null
    }
    setState({ ...res.state, log: [...res.state.log, ...(res.messages ?? [])] })
    return res
  }

  const currentListing = modal?.kind === 'haggle' ? state.market.listings.find((l) => l.uid === modal.uid) : null
  const currentAuction = modal?.kind === 'auction' ? state.market.auctions.find((a) => a.uid === modal.uid) : null

  return (
    <div className="app">
      <Header state={state} />
      {flash && <div className={`flash flash-${flash.tone}`}>{flash.msg}</div>}

      <div className="layout">
        <main className="main">
          <nav className="tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`tab ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {t.id === 'case' && state.inventory.length > 0 && <span className="tab-count">{state.inventory.length}</span>}
              </button>
            ))}
          </nav>

          {tab === 'market' && (
            <Market
              state={state}
              onBuy={onBuy}
              onAuth={onAuth}
              onHaggle={(uid) => setModal({ kind: 'haggle', uid })}
              onBid={(uid) => setModal({ kind: 'auction', uid })}
            />
          )}
          {tab === 'case' && (
            <Case state={state} onSell={onSell} onGrade={onGrade} onRestore={onRestore} onEnshrine={onEnshrine} />
          )}
          {tab === 'collection' && <Collection state={state} />}
        </main>

        <Sidebar state={state} onTravel={onTravel} onOpenPerks={() => setModal({ kind: 'perks' })} onRetire={onRetire} />
      </div>

      {currentListing && (
        <HaggleModal
          state={state}
          listing={currentListing}
          onOffer={onOffer}
          onBuyAt={onBuyCounter}
          onClose={() => setModal(null)}
        />
      )}
      {currentAuction && (
        <AuctionModal state={state} auction={currentAuction} onBid={onBid} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'perks' && (
        <LevelUpModal state={state} onChoose={onChoose} onClose={() => setModal(null)} />
      )}

      <footer className="footer">
        HugWars: Grand Collection — a collectible-flipping game. All hunts, no felonies.
      </footer>
    </div>
  )
}
