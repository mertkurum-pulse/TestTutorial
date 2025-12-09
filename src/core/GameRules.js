import Card from './Card.js';

class GameRules {
  static canMoveToTableau(cards, targetPile) {
    if (!cards || cards.length === 0) return false;

    const topCard = cards[0];

    if (targetPile.length === 0) {
      return topCard.rank === 'K';
    }

    const targetCard = targetPile[targetPile.length - 1];

    if (!targetCard.faceUp) return false;

    return Card.canStack(topCard, targetCard);
  }

  static canMoveToFoundation(card, foundation) {
    if (!card) return false;

    if (foundation.length === 0) {
      return card.rank === 'A';
    }

    const topCard = foundation[foundation.length - 1];
    return Card.canAddToFoundation(card, topCard);
  }

  static canMoveFromWaste(gameState) {
    return gameState.waste.length > 0;
  }

  static canMoveFromTableau(pile, cardIndex) {
    if (cardIndex >= pile.length) return false;

    const card = pile[cardIndex];
    return card.faceUp;
  }

  static validateMove(gameState, from, to, cardIndex = null) {
    if (from.type === 'stock') {
      return false;
    }

    if (from.type === 'waste') {
      const card = gameState.waste[gameState.waste.length - 1];
      if (!card) return false;

      if (to.type === 'foundation') {
        return GameRules.canMoveToFoundation(card, gameState.foundations[to.index]);
      }

      if (to.type === 'tableau') {
        return GameRules.canMoveToTableau([card], gameState.tableau[to.index]);
      }

      return false;
    }

    if (from.type === 'tableau') {
      const pile = gameState.tableau[from.index];
      if (cardIndex === null || cardIndex === undefined) {
        cardIndex = pile.length - 1;
      }

      if (!GameRules.canMoveFromTableau(pile, cardIndex)) {
        return false;
      }

      const cards = pile.slice(cardIndex);

      if (to.type === 'foundation') {
        if (cards.length !== 1) return false;
        return GameRules.canMoveToFoundation(cards[0], gameState.foundations[to.index]);
      }

      if (to.type === 'tableau') {
        if (from.index === to.index) return false;
        return GameRules.canMoveToTableau(cards, gameState.tableau[to.index]);
      }

      return false;
    }

    if (from.type === 'foundation') {
      const pile = gameState.foundations[from.index];
      if (pile.length === 0) return false;

      const card = pile[pile.length - 1];

      if (to.type === 'tableau') {
        return GameRules.canMoveToTableau([card], gameState.tableau[to.index]);
      }

      return false;
    }

    return false;
  }

  static canMove(gameState, from, to, cardIndex = null) {
    // Just check if move is valid without executing it
    return GameRules.validateMove(gameState, from, to, cardIndex);
  }

  static executeMove(gameState, from, to, cardIndex = null) {
    if (!GameRules.validateMove(gameState, from, to, cardIndex)) {
      return false;
    }

    let fromPile, toPile, actualCardIndex;

    if (from.type === 'waste') {
      fromPile = gameState.waste;
      actualCardIndex = fromPile.length - 1;
    } else if (from.type === 'tableau') {
      fromPile = gameState.tableau[from.index];
      actualCardIndex = cardIndex !== null && cardIndex !== undefined ? cardIndex : fromPile.length - 1;
    } else if (from.type === 'foundation') {
      fromPile = gameState.foundations[from.index];
      actualCardIndex = fromPile.length - 1;
    } else {
      return false;
    }

    if (to.type === 'foundation') {
      toPile = gameState.foundations[to.index];
    } else if (to.type === 'tableau') {
      toPile = gameState.tableau[to.index];
    } else {
      return false;
    }

    const revealedCard = gameState.moveCard(fromPile, toPile, actualCardIndex);
    return revealedCard;
  }

  static getHint(gameState) {
    for (let i = 0; i < gameState.tableau.length; i++) {
      const pile = gameState.tableau[i];
      if (pile.length === 0) continue;

      const card = pile[pile.length - 1];

      for (let f = 0; f < gameState.foundations.length; f++) {
        if (GameRules.canMoveToFoundation(card, gameState.foundations[f])) {
          return { from: { type: 'tableau', index: i }, to: { type: 'foundation', index: f } };
        }
      }
    }

    if (gameState.waste.length > 0) {
      const card = gameState.waste[gameState.waste.length - 1];

      for (let f = 0; f < gameState.foundations.length; f++) {
        if (GameRules.canMoveToFoundation(card, gameState.foundations[f])) {
          return { from: { type: 'waste' }, to: { type: 'foundation', index: f } };
        }
      }

      for (let t = 0; t < gameState.tableau.length; t++) {
        if (GameRules.canMoveToTableau([card], gameState.tableau[t])) {
          return { from: { type: 'waste' }, to: { type: 'tableau', index: t } };
        }
      }
    }

    for (let i = 0; i < gameState.tableau.length; i++) {
      const pile = gameState.tableau[i];
      if (pile.length === 0) continue;

      for (let cardIdx = 0; cardIdx < pile.length; cardIdx++) {
        if (!pile[cardIdx].faceUp) continue;

        const cards = pile.slice(cardIdx);

        for (let t = 0; t < gameState.tableau.length; t++) {
          if (i === t) continue;

          if (GameRules.canMoveToTableau(cards, gameState.tableau[t])) {
            return { from: { type: 'tableau', index: i }, to: { type: 'tableau', index: t }, cardIndex: cardIdx };
          }
        }
      }
    }

    return null;
  }
}

export default GameRules;
