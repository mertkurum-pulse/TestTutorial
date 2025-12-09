/**
 * LayoutCalculator
 * Utility for calculating game layout positions
 */

class LayoutCalculator {
  /**
   * Calculate card dimensions based on screen size and config
   * @param {number} screenWidth - Screen width in pixels
   * @param {number} screenHeight - Screen height in pixels
   * @param {Object} visualConfig - Visual configuration
   * @returns {Object} Card dimensions object
   */
  static calculateCardDimensions(screenWidth, screenHeight, visualConfig) {
    const layout = visualConfig.layout;
    const cards = visualConfig.theme.cards;

    const margin = Math.floor(screenWidth * (layout.marginRatio || 0.02));
    const availableWidth = screenWidth - (margin * 2);
    const cardWidth = Math.min(Math.floor(availableWidth / 7.2), layout.cardWidthMax);
    const cardHeight = Math.floor(cardWidth * cards.aspectRatio);
    const cardSpacing = Math.max(layout.cardSpacingMin, Math.floor(screenWidth * cards.spacing));
    const stackOffset = Math.max(layout.stackOffsetMin, Math.floor(cardHeight * cards.stackOffsetRatio));
    const cardBorderRadius = Math.max(6, Math.floor(cardWidth * cards.borderRadius));

    return {
      cardWidth,
      cardHeight,
      cardSpacing,
      stackOffset,
      cardBorderRadius,
      margin
    };
  }

  /**
   * Calculate complete game layout
   * @param {number} canvasWidth - Canvas width
   * @param {number} canvasHeight - Canvas height
   * @param {Object} dimensions - Card dimensions from calculateCardDimensions
   * @param {Object} visualConfig - Visual configuration
   * @returns {Object} Layout object with positions for all piles
   */
  static calculateLayout(canvasWidth, canvasHeight, dimensions, visualConfig) {
    const layout = visualConfig.layout;
    const { cardWidth, cardHeight, cardSpacing } = dimensions;

    const hudHeight = layout.hudHeight || 80;
    const topPadding = Math.floor(canvasHeight * (layout.topPaddingRatio || 0.03));
    const totalTopSpace = hudHeight + topPadding;

    // Tableau calculation (needed for alignment)
    const tableauStartY = totalTopSpace + cardHeight + cardSpacing * 2 + 20;
    const tableauWidth = 7 * cardWidth + 6 * cardSpacing;
    const tableauStartX = (canvasWidth - tableauWidth) / 2;

    // Foundation positions (aligned with first 4 tableau columns)
    const foundationSpacing = Math.max(3, Math.floor(cardSpacing * layout.foundationSpacing));
    const foundations = [];
    for (let i = 0; i < 4; i++) {
      foundations.push({
        x: tableauStartX + i * (cardWidth + foundationSpacing),
        y: totalTopSpace
      });
    }

    // Stock position (aligned with 7th tableau column)
    const stock = {
      x: tableauStartX + 6 * (cardWidth + cardSpacing),
      y: totalTopSpace
    };

    // Waste position (next to stock, accounting for card overlap)
    const wasteOverlap = Math.floor(cardWidth * layout.wasteOverlapRatio);
    const waste = {
      x: stock.x - cardWidth - (2 * wasteOverlap) - cardSpacing,
      y: totalTopSpace
    };

    // Tableau positions
    const tableau = [];
    for (let i = 0; i < 7; i++) {
      tableau.push({
        x: tableauStartX + i * (cardWidth + cardSpacing),
        y: tableauStartY
      });
    }

    return {
      stock,
      waste,
      foundations,
      tableau
    };
  }

  /**
   * Calculate Y offset for a card in a pile
   * @param {number} cardIndex - Index of card in pile
   * @param {Array} pile - Card pile array
   * @param {number} cardHeight - Card height
   * @param {Object} visualConfig - Visual configuration
   * @returns {number} Y offset for card
   */
  static calculateCardYOffset(cardIndex, pile, cardHeight, visualConfig) {
    const cards = visualConfig.theme.cards;
    let cumulativeY = 0;

    for (let i = 0; i < cardIndex; i++) {
      const card = pile[i];
      const cardOffset = card.faceUp
        ? Math.floor(cardHeight * cards.faceUpOffsetRatio)
        : Math.floor(cardHeight * cards.faceDownOffsetRatio);
      cumulativeY += cardOffset;
    }

    return cumulativeY;
  }

  /**
   * Get the Y position for a card at a specific index in a tableau pile
   * @param {Object} tableauPos - Tableau pile position {x, y}
   * @param {number} cardIndex - Index of card in pile
   * @param {Array} pile - Card pile array
   * @param {number} cardHeight - Card height
   * @param {Object} visualConfig - Visual configuration
   * @returns {number} Y position
   */
  static getTableauCardY(tableauPos, cardIndex, pile, cardHeight, visualConfig) {
    const offset = LayoutCalculator.calculateCardYOffset(cardIndex, pile, cardHeight, visualConfig);
    return tableauPos.y + offset;
  }
}

export default LayoutCalculator;
