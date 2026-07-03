// Static game data for HugWars: Grand Collection.
// An open-ended collectible-toy trading sim. You travel US cities buying and
// selling toys, judging condition and authenticity, grading/restoring them,
// riding hype cycles, winning auctions, and enshrining "grail" items until the
// Grand Collection is complete.

export const GAME_CONFIG = {
  startingCash: 1500,
  startingCapacity: 14, // instances you can carry in your collection case
  gradingFee: 45,
  gradingDays: 2, // days until a graded item comes back
  authFee: 25, // cost to authenticate a market listing before buying
  restoreBaseCost: 35,
  xpBase: 120, // XP required for level 2; scales up per level
  xpGrowth: 1.45,
  maxTrends: 3,
}

// --- Conditions ------------------------------------------------------------
// Ordered worst -> best. `rank` lets us compare and restore upward.
export const CONDITIONS = [
  { id: 'poor', name: 'Poor', short: 'PR', rank: 0, mult: 0.35 },
  { id: 'good', name: 'Good', short: 'GD', rank: 1, mult: 0.62 },
  { id: 'complete', name: 'Complete', short: 'CIB', rank: 2, mult: 1.0 },
  { id: 'boxed', name: 'Boxed', short: 'BOX', rank: 3, mult: 1.65 },
  { id: 'sealed', name: 'Sealed', short: 'SLD', rank: 4, mult: 2.7 },
]

export const CONDITION_BY_ID = Object.fromEntries(CONDITIONS.map((c) => [c.id, c]))

// --- Rarity ----------------------------------------------------------------
export const RARITY = {
  common: { id: 'common', name: 'Common', weight: 42, color: '#93a1b1' },
  uncommon: { id: 'uncommon', name: 'Uncommon', weight: 28, color: '#3fb950' },
  rare: { id: 'rare', name: 'Rare', weight: 12, color: '#6ea8fe' },
  grail: { id: 'grail', name: 'GRAIL', weight: 2, color: '#f0a500' },
}

// --- Toy types -------------------------------------------------------------
// `base` = typical value of an authentic, ungraded item in "Complete" condition.
// `category` drives hype trends and city specialties. `fakeRisk` is the base
// probability a given market listing of this type is counterfeit.
export const TOY_TYPES = [
  // Everyday flippers
  { id: 'beanie', name: 'Beanie Babies', emoji: '🐻', category: 'plush', rarity: 'common', base: 45, fakeRisk: 0.08 },
  { id: 'funko', name: 'Funko Pop', emoji: '📦', category: 'figures', rarity: 'common', base: 60, fakeRisk: 0.05 },
  { id: 'hotwheels', name: 'Hot Wheels', emoji: '🏎️', category: 'diecast', rarity: 'common', base: 40, fakeRisk: 0.04 },
  { id: 'cards_common', name: 'Trading Cards', emoji: '🃏', category: 'cards', rarity: 'common', base: 55, fakeRisk: 0.12 },
  { id: 'minifig', name: 'LEGO Minifig', emoji: '🧱', category: 'lego', rarity: 'uncommon', base: 120, fakeRisk: 0.1 },
  { id: 'figure', name: 'Action Figure', emoji: '🦸', category: 'figures', rarity: 'uncommon', base: 160, fakeRisk: 0.09 },
  { id: 'barbie', name: 'Vintage Barbie', emoji: '👗', category: 'dolls', rarity: 'uncommon', base: 210, fakeRisk: 0.07 },
  { id: 'comic', name: 'Silver-Age Comic', emoji: '📕', category: 'comics', rarity: 'uncommon', base: 240, fakeRisk: 0.14 },
  { id: 'train', name: 'Model Train Car', emoji: '🚂', category: 'diecast', rarity: 'rare', base: 380, fakeRisk: 0.06 },
  { id: 'anime', name: 'Anime Figure', emoji: '🌸', category: 'anime', rarity: 'rare', base: 320, fakeRisk: 0.15 },
  { id: 'cart', name: 'Retro Game Cart', emoji: '🕹️', category: 'videogame', rarity: 'rare', base: 300, fakeRisk: 0.18 },
  { id: 'robot', name: 'Tin Robot', emoji: '🤖', category: 'robots', rarity: 'rare', base: 460, fakeRisk: 0.1 },

  // Grails — the Grand Collection targets. Seldom appear; huge value.
  { id: 'g_boba', name: 'Rocket-Firing Boba Fett', emoji: '🚀', category: 'figures', rarity: 'grail', base: 9000, fakeRisk: 0.3 },
  { id: 'g_dragon', name: '1st-Ed Holo Dragon', emoji: '🐉', category: 'cards', rarity: 'grail', base: 11000, fakeRisk: 0.35 },
  { id: 'g_barbie', name: '1959 #1 Barbie', emoji: '💃', category: 'dolls', rarity: 'grail', base: 8000, fakeRisk: 0.22 },
  { id: 'g_atomic', name: "Prototype 'Atomic Man'", emoji: '⚛️', category: 'robots', rarity: 'grail', base: 12000, fakeRisk: 0.2 },
  { id: 'g_starquest', name: "Sealed 'Star Quest'", emoji: '🛸', category: 'videogame', rarity: 'grail', base: 10000, fakeRisk: 0.28 },
  { id: 'g_goldbrick', name: 'Solid Gold LEGO Brick', emoji: '🟨', category: 'lego', rarity: 'grail', base: 15000, fakeRisk: 0.25 },
  { id: 'g_bear', name: 'Original 1902 Steiff Bear', emoji: '🧸', category: 'plush', rarity: 'grail', base: 7000, fakeRisk: 0.18 },
  { id: 'g_cel', name: 'Hand-Painted Anime Cel', emoji: '🎨', category: 'anime', rarity: 'grail', base: 8500, fakeRisk: 0.3 },
]

export const TYPE_BY_ID = Object.fromEntries(TOY_TYPES.map((t) => [t.id, t]))

// --- The Grand Collection --------------------------------------------------
// Each entry names a grail and the minimum condition (and optional grade) it
// must be in to be enshrined. Complete every slot to win.
export const GRAND_COLLECTION = [
  { typeId: 'g_boba', minCondition: 'complete', minGrade: 8 },
  { typeId: 'g_dragon', minCondition: 'sealed', minGrade: 9 },
  { typeId: 'g_barbie', minCondition: 'sealed', minGrade: null },
  { typeId: 'g_atomic', minCondition: 'complete', minGrade: null },
  { typeId: 'g_starquest', minCondition: 'sealed', minGrade: 8 },
  { typeId: 'g_goldbrick', minCondition: 'good', minGrade: null },
  { typeId: 'g_bear', minCondition: 'good', minGrade: null },
  { typeId: 'g_cel', minCondition: 'boxed', minGrade: null },
]

// --- Cities (one country: USA) --------------------------------------------
// `specialties` are the categories that appear more often and slightly cheaper
// here. `x`,`y` are rough map coords used to price airfare by distance.
export const CITIES = [
  { id: 'nyc', name: 'New York', emoji: '🗽', x: 92, y: 26, specialties: ['comics', 'cards'], risk: 0.14 },
  { id: 'la', name: 'Los Angeles', emoji: '🌴', x: 10, y: 62, specialties: ['figures', 'dolls'], risk: 0.12 },
  { id: 'chicago', name: 'Chicago', emoji: '🌆', x: 66, y: 33, specialties: ['diecast', 'plush'], risk: 0.1 },
  { id: 'vegas', name: 'Las Vegas', emoji: '🎰', x: 22, y: 55, specialties: ['figures', 'robots'], risk: 0.2 },
  { id: 'seattle', name: 'Seattle', emoji: '🌲', x: 12, y: 12, specialties: ['videogame', 'anime'], risk: 0.09 },
  { id: 'atlanta', name: 'Atlanta', emoji: '🍑', x: 76, y: 60, specialties: ['comics', 'figures'], risk: 0.11 },
  { id: 'dallas', name: 'Dallas', emoji: '🤠', x: 54, y: 68, specialties: ['diecast', 'dolls'], risk: 0.1 },
  { id: 'miami', name: 'Miami', emoji: '🏖️', x: 84, y: 88, specialties: ['dolls', 'plush'], risk: 0.13 },
  { id: 'sf', name: 'San Francisco', emoji: '🌉', x: 8, y: 45, specialties: ['videogame', 'robots'], risk: 0.11 },
  { id: 'boston', name: 'Boston', emoji: '⚓', x: 95, y: 20, specialties: ['comics', 'lego'], risk: 0.1 },
]

export const CITY_BY_ID = Object.fromEntries(CITIES.map((c) => [c.id, c]))
export const STARTING_CITY = 'chicago'

// --- Perks -----------------------------------------------------------------
// Chosen on level-up. Each perk id is checked by the engine's formulas.
export const PERKS = [
  { id: 'sharp_eye', name: 'Sharp Eye', emoji: '🕵️', desc: 'Auto-spot ~35% of fakes on market listings.' },
  { id: 'negotiator', name: 'Negotiator', emoji: '🤝', desc: 'Sellers accept lower offers when you haggle.' },
  { id: 'restorer', name: 'Master Restorer', emoji: '🔧', desc: 'Restoration is cheaper and far more likely to succeed.' },
  { id: 'flyer', name: 'Frequent Flyer', emoji: '✈️', desc: '40% off all airfare.' },
  { id: 'connoisseur', name: 'Connoisseur', emoji: '🔮', desc: 'Grails and rares appear more often as you hunt.' },
  { id: 'insider', name: 'Grading Insider', emoji: '💎', desc: 'Grading is cheaper, faster, and grades higher.' },
  { id: 'bigcase', name: 'Big Case', emoji: '🧰', desc: '+8 collection slots.' },
  { id: 'trendsetter', name: 'Trendsetter', emoji: '📡', desc: 'Sell into hype trends for even more.' },
]

export const PERK_BY_ID = Object.fromEntries(PERKS.map((p) => [p.id, p]))

// Hype trend templates. When a trend is active, matching categories shift value.
export const TREND_TEMPLATES = [
  { headline: 'Blockbuster superhero movie drops this week!', category: 'figures', dir: 1 },
  { headline: 'Hit anime announces a final season.', category: 'anime', dir: 1 },
  { headline: 'Retro gaming documentary goes viral.', category: 'videogame', dir: 1 },
  { headline: 'A-list celeb spotted collecting vintage dolls.', category: 'dolls', dir: 1 },
  { headline: 'Record comic sale makes national news.', category: 'comics', dir: 1 },
  { headline: 'Nostalgia wave: everyone wants their childhood plush.', category: 'plush', dir: 1 },
  { headline: 'Grading backlog spooks card investors.', category: 'cards', dir: -1 },
  { headline: 'Factory reissue floods the diecast market.', category: 'diecast', dir: -1 },
  { headline: 'Counterfeit scandal rocks the robot-toy scene.', category: 'robots', dir: -1 },
  { headline: 'LEGO announces a huge re-release wave.', category: 'lego', dir: -1 },
]
