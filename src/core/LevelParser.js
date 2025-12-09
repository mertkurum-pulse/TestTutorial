import Card from './Card.js';

class LevelParser {
  static parse(seed) {
    let parts = seed.split('|');

    if (parts[0] === '') parts.shift();
    if (parts[parts.length - 1] === '') parts.pop();

    if (parts.length !== 12) {
      throw new Error(`Invalid seed format: expected 12 parts, got ${parts.length}`);
    }

    return {
      foundations: [
        LevelParser.parseCardList(parts[0]),
        LevelParser.parseCardList(parts[1]),
        LevelParser.parseCardList(parts[2]),
        LevelParser.parseCardList(parts[3])
      ],
      stock: LevelParser.parseCardList(parts[4]),
      waste: [],
      tableau: [
        LevelParser.parseCardList(parts[5]),
        LevelParser.parseCardList(parts[6]),
        LevelParser.parseCardList(parts[7]),
        LevelParser.parseCardList(parts[8]),
        LevelParser.parseCardList(parts[9]),
        LevelParser.parseCardList(parts[10]),
        LevelParser.parseCardList(parts[11])
      ]
    };
  }

  static parseCardList(cardStr) {
    if (!cardStr || cardStr.trim() === '') {
      return [];
    }

    return cardStr.split(',').map(cs => Card.fromString(cs.trim()));
  }

  static serialize(gameState) {
    const foundations = gameState.foundations.map(pile =>
      LevelParser.serializeCardList(pile)
    ).join('|');

    const stock = LevelParser.serializeCardList(gameState.stock);

    const tableau = gameState.tableau.map(pile =>
      LevelParser.serializeCardList(pile)
    ).join('|');

    return `|${foundations}|${stock}|${tableau}|`;
  }

  static serializeCardList(cards) {
    if (!cards || cards.length === 0) {
      return '';
    }
    return cards.map(card => card.toString()).join(',');
  }
}

export default LevelParser;
