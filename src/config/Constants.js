/**
 * Game Constants
 * Central location for all game constants and enums
 */

class Constants {
  // Card suits
  static SUITS = {
    HEARTS: 'H',
    DIAMONDS: 'D',
    CLUBS: 'C',
    SPADES: 'S'
  };

  static SUIT_NAMES = {
    H: 'hearts',
    D: 'diamonds',
    C: 'clubs',
    S: 'spades'
  };

  // Card ranks
  static RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  // Rank values for foundation building
  static RANK_VALUES = {
    'A': 1,
    '2': 2,
    '3': 3,
    '4': 4,
    '5': 5,
    '6': 6,
    '7': 7,
    '8': 8,
    '9': 9,
    '10': 10,
    'J': 11,
    'Q': 12,
    'K': 13
  };

  // Card colors
  static CARD_COLORS = {
    RED: 'red',
    BLACK: 'black'
  };

  // Pile types
  static PILE_TYPES = {
    STOCK: 'stock',
    WASTE: 'waste',
    FOUNDATION: 'foundation',
    TABLEAU: 'tableau'
  };

  // Game rules
  static GAME_RULES = {
    DECK_SIZE: 52,
    FOUNDATION_COUNT: 4,
    TABLEAU_COUNT: 7,
    FOUNDATION_START_RANK: 'A',
    EMPTY_COLUMN_RANK: 'K',
    MAX_HISTORY_SIZE: 50
  };

  // Scoring
  static SCORING = {
    POINTS_PER_FOUNDATION_CARD: 10
  };

  // Input thresholds
  static INPUT = {
    TAP_TIME_THRESHOLD: 300, // ms
    DRAG_THRESHOLD_RATIO: 0.05 // 5% of card width
  };

  // Mobile breakpoint
  static BREAKPOINTS = {
    MOBILE: 768 // px
  };

  /**
   * Get rank value (1-13)
   * @param {string} rank - Card rank (A, 2-10, J, Q, K)
   * @returns {number} Numeric value
   */
  static getRankValue(rank) {
    return Constants.RANK_VALUES[rank] || 0;
  }

  /**
   * Check if suit is red
   * @param {string} suit - Card suit (H, D, C, S)
   * @returns {boolean} True if red suit
   */
  static isRedSuit(suit) {
    return suit === Constants.SUITS.HEARTS || suit === Constants.SUITS.DIAMONDS;
  }

  /**
   * Get card color
   * @param {string} suit - Card suit (H, D, C, S)
   * @returns {string} 'red' or 'black'
   */
  static getCardColor(suit) {
    return Constants.isRedSuit(suit) ? Constants.CARD_COLORS.RED : Constants.CARD_COLORS.BLACK;
  }

  /**
   * Check if device is mobile
   * @returns {boolean} True if mobile
   */
  static isMobile() {
    return window.innerWidth < Constants.BREAKPOINTS.MOBILE;
  }
}

export default Constants;
