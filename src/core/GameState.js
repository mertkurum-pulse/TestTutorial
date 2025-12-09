import Card from './Card.js';
import LevelParser from './LevelParser.js';

class GameState {
  constructor(config) {
    this.config = config;
    this.foundations = [[], [], [], []];
    this.tableau = [[], [], [], [], [], [], []];
    this.stock = [];
    this.waste = [];
    this.stockIndex = 0;
    this.moveCount = 0;
    this.score = 0;
    this.gameWon = false;
    this.gameOver = false;
    this.history = [];

    if (config.levelSeed) {
      this.loadFromSeed(config.levelSeed);
    } else {
      this.initializeNewGame();
    }
  }

  loadFromSeed(seed) {
    const parsed = LevelParser.parse(seed);
    this.foundations = parsed.foundations;
    this.tableau = parsed.tableau;
    this.stock = parsed.stock || [];
    this.waste = parsed.waste;
    this.stockIndex = 0;
  }

  initializeNewGame() {
    const deck = this.createShuffledDeck();
    let cardIndex = 0;

    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const card = deck[cardIndex++];
        if (row === col) {
          card.faceUp = true;
        }
        this.tableau[col].push(card);
      }
    }

    while (cardIndex < deck.length) {
      this.stock.push(deck[cardIndex++]);
    }
  }

  createShuffledDeck() {
    const deck = [];
    const suits = ['H', 'D', 'C', 'S'];
    const ranks = Card.RANKS;

    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push(new Card(rank, suit, false));
      }
    }

    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    return deck;
  }

  drawFromStock() {
    if (this.stock.length === 0) {
      while (this.waste.length > 0) {
        const card = this.waste.pop();
        card.faceUp = false;
        this.stock.push(card);
      }
      this.stockIndex = 0;
      return [];
    }

    const drawCount = this.config.drawCount || 3;
    const drawnCards = [];
    for (let i = 0; i < drawCount && this.stock.length > 0; i++) {
      const card = this.stock.pop();
      card.faceUp = true;
      this.waste.push(card);
      drawnCards.push(card);
    }
    return drawnCards;
  }

  moveCard(fromPile, toPile, cardIndex) {
    this.saveHistory();

    const cards = fromPile.splice(cardIndex);
    toPile.push(...cards);

    let revealedCard = null;
    if (fromPile.length > 0 && !fromPile[fromPile.length - 1].faceUp) {
      revealedCard = fromPile[fromPile.length - 1];
      fromPile[fromPile.length - 1].flip();
    }

    this.moveCount++;
    this.updateScore();
    
    return revealedCard;
  }

  saveHistory() {
    const state = {
      foundations: this.foundations.map(pile => [...pile]),
      tableau: this.tableau.map(pile => [...pile]),
      waste: [...this.waste],
      stock: [...this.stock],
      moveCount: this.moveCount,
      score: this.score
    };
    this.history.push(state);

    if (this.history.length > 50) {
      this.history.shift();
    }
  }

  undo() {
    if (this.history.length === 0) return false;

    const state = this.history.pop();
    this.foundations = state.foundations;
    this.tableau = state.tableau;
    this.waste = state.waste;
    this.stock = state.stock;
    this.moveCount = state.moveCount;
    this.score = state.score;

    return true;
  }

  updateScore() {
    this.score = this.foundations.reduce((sum, pile) => sum + pile.length, 0) * 10;
  }

  checkWin() {
    const allCardsInFoundations = this.foundations.every(pile => pile.length === 13);
    if (allCardsInFoundations) {
      this.gameWon = true;
      this.gameOver = true;
    }
    return this.gameWon;
  }

  canAutoCollect() {
    if (this.waste.length > 0 || this.stock.length > 0) {
      return false;
    }

    for (const pile of this.tableau) {
      for (const card of pile) {
        if (!card.faceUp) {
          return false;
        }
      }
    }

    return true;
  }

  autoCollect() {
    let moved = true;
    while (moved) {
      moved = false;

      for (let i = 0; i < this.tableau.length; i++) {
        const pile = this.tableau[i];
        if (pile.length === 0) continue;

        const card = pile[pile.length - 1];

        for (let f = 0; f < this.foundations.length; f++) {
          const foundation = this.foundations[f];
          if (Card.canAddToFoundation(card, foundation[foundation.length - 1])) {
            pile.pop();
            foundation.push(card);
            moved = true;
            this.updateScore();
            break;
          }
        }

        if (moved) break;
      }
    }

    this.checkWin();
  }

  serialize() {
    return LevelParser.serialize(this);
  }
}

export default GameState;
