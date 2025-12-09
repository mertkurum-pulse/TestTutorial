class Card {
  static SUITS = {
    H: 'hearts',
    D: 'diamonds',
    C: 'clubs',
    S: 'spades'
  };

  static RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  constructor(rank, suit, faceUp = false) {
    this.rank = rank;
    this.suit = suit;
    this.faceUp = faceUp;
  }

  get value() {
    return Card.RANKS.indexOf(this.rank) + 1;
  }

  get color() {
    return (this.suit === 'H' || this.suit === 'D') ? 'red' : 'black';
  }

  get suitName() {
    return Card.SUITS[this.suit];
  }

  flip() {
    this.faceUp = !this.faceUp;
  }

  toString() {
    return `${this.rank}${this.suit}(${this.faceUp ? 'u' : 'd'})`;
  }

  static fromString(cardStr) {
    const match = cardStr.match(/^([A2-9]|10|[JQK])([HDCS])\(([ud])\)$/);
    if (!match) {
      throw new Error(`Invalid card format: ${cardStr}`);
    }
    const [, rank, suit, faceState] = match;
    return new Card(rank, suit, faceState === 'u');
  }

  static canStack(cardAbove, cardBelow) {
    if (!cardAbove || !cardBelow) return false;
    return cardAbove.value === cardBelow.value - 1 &&
           cardAbove.color !== cardBelow.color;
  }

  static canAddToFoundation(card, foundationTop) {
    if (!card) return false;
    if (!foundationTop) {
      return card.rank === 'A';
    }
    return card.suit === foundationTop.suit &&
           card.value === foundationTop.value + 1;
  }
}

export default Card;
