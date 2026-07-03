// Title and end screens.
import { GAME_CONFIG } from '../game/logic.js'
import {
  GRAND_COLLECTION,
  TYPE_BY_ID,
  collectionProgress,
  netWorth,
  scoreRank,
} from '../game/logic.js'
import { ItemFace, money } from './ui.jsx'

export function TitleScreen({ onStart }) {
  return (
    <div className="screen">
      <div className="screen-card">
        <div className="screen-emoji">🧸🔨💎</div>
        <h1>HUGWARS</h1>
        <p className="tagline">Grand Collection</p>
        <div className="briefing">
          <p>
            You've gone pro as a toy flipper. Crisscross the country hunting deals, judge every item's{' '}
            <strong>condition</strong> and <strong>authenticity</strong>, and turn a{' '}
            <strong>{money(GAME_CONFIG.startingCash)}</strong> stake into a legendary hoard.
          </p>
          <p className="goal">
            🏛️ <strong>Goal:</strong> track down all {GRAND_COLLECTION.length} grail toys — in the required condition — and
            enshrine them in the Grand Collection.
          </p>
          <ul>
            <li>💎 <strong>Grade</strong> pristine finds to multiply their value.</li>
            <li>🔧 <strong>Restore</strong> rough ones; <strong>authenticate</strong> to dodge fakes.</li>
            <li>🔨 Win <strong>auctions</strong>, <strong>haggle</strong> deals, and ride <strong>hype cycles</strong>.</li>
            <li>⭐ <strong>Level up</strong> to unlock perks that bend the game your way.</li>
          </ul>
        </div>
        <button className="btn btn-big" onClick={onStart}>
          Start Hunting ▸
        </button>
      </div>
    </div>
  )
}

export function GameOverScreen({ state, onRestart }) {
  const prog = collectionProgress(state)
  const rank = scoreRank(state)
  const worth = netWorth(state)
  const won = state.won
  return (
    <div className="screen">
      <div className="screen-card">
        <div className="screen-emoji">{won ? '👑' : rank.emoji}</div>
        <h1>{won ? 'You Win!' : 'Retired'}</h1>
        <p className="tagline">{won ? 'The Grand Collection is complete' : `After ${state.day} days on the hunt`}</p>

        <div className="final-collection">
          {GRAND_COLLECTION.map((slot) => {
            const owned = state.collection[slot.typeId]
            return (
              <div key={slot.typeId} className={`final-slot ${owned ? 'got' : ''}`} title={TYPE_BY_ID[slot.typeId].name}>
                <ItemFace typeId={slot.typeId} size="1.7rem" />
              </div>
            )
          })}
        </div>

        <div className="score-summary">
          <div className="score-row">
            <span>Grails enshrined</span>
            <span>
              {prog.filled} / {prog.total}
            </span>
          </div>
          <div className="score-row">
            <span>Cash</span>
            <span>{money(state.cash)}</span>
          </div>
          <div className="score-row">
            <span>Flips completed</span>
            <span>{state.stats.flips}</span>
          </div>
          <div className="score-row total">
            <span>Final net worth</span>
            <span className="pos">{money(worth)}</span>
          </div>
        </div>
        <p className="rank">
          Rank: <strong>{rank.emoji} {rank.title}</strong>
        </p>
        <button className="btn btn-big" onClick={onRestart}>
          Play Again ▸
        </button>
      </div>
    </div>
  )
}
