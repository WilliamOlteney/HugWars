// Static game data for Toy Wars.
// A Drug Wars-style arbitrage game re-themed around flipping collectible toys.

export const GAME_CONFIG = {
  totalDays: 30,
  startingCash: 2000,
  startingDebt: 5500,
  startingBank: 0,
  startingCapacity: 100, // slots in your display case
  loanInterestRate: 0.1, // 10% per day on outstanding debt
  bankInterestRate: 0.02, // 2% per day on banked cash
}

// The toys you buy and sell. Each has a plausible price range.
// Volatile items have wider ranges and are more likely to spike/crash.
export const ITEMS = [
  { id: 'beanie', name: 'Beanie Babies', emoji: '🐻', min: 8, max: 90, volatile: true },
  { id: 'funko', name: 'Funko Pops', emoji: '📦', min: 15, max: 140, volatile: false },
  { id: 'hotwheels', name: 'Hot Wheels', emoji: '🏎️', min: 4, max: 120, volatile: false },
  { id: 'lego', name: 'LEGO Sets', emoji: '🧱', min: 60, max: 520, volatile: false },
  { id: 'figures', name: 'Action Figures', emoji: '🦸', min: 25, max: 380, volatile: true },
  { id: 'barbie', name: 'Vintage Barbie', emoji: '👗', min: 40, max: 700, volatile: true },
  { id: 'cards', name: 'Trading Cards', emoji: '🃏', min: 5, max: 1400, volatile: true },
  { id: 'trains', name: 'Model Trains', emoji: '🚂', min: 120, max: 1900, volatile: true },
]

// Markets you travel between. Traveling consumes a day.
export const LOCATIONS = [
  { id: 'flea', name: 'Flea Market', emoji: '🏷️' },
  { id: 'comiccon', name: 'Comic Convention', emoji: '🦹' },
  { id: 'auction', name: 'Online Auction', emoji: '💻' },
  { id: 'toyfair', name: 'Toy Fair', emoji: '🎪' },
  { id: 'garage', name: 'Garage Sales', emoji: '🚗' },
  { id: 'expo', name: 'Collectors Expo', emoji: '🏛️' },
]

export const STARTING_LOCATION = 'flea'
