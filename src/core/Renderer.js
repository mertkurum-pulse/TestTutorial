import LayoutCalculator from '../utils/LayoutCalculator.js';

/**
 * Renderer
 * Handles all canvas rendering for the game
 */
class Renderer {
  constructor(canvas, assets, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
    this.config = config;

    // Enable high quality image rendering
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';

    this.updateDimensions();
    this.layout = this.calculateLayout();
    this.draggedCards = null;
    this.dragOffset = { x: 0, y: 0 };

    // Animation state
    this.isAnimating = false;
    this.animationStartTime = 0;
    this.animationDuration = config.visual.animations.snapDuration;
    
    // Drag lift effect
    this.dragLiftProgress = 0;
    this.dragLiftDuration = 150; // Quick lift animation

    // Shake animation state
    this.isShaking = false;
    this.shakeStartTime = 0;
    this.shakeDuration = config.visual.animations.shakeDuration;
    this.shakeCards = [];
    this.shakeBaseX = 0;
    this.shakeBaseY = 0;
    this.shakeSource = null;

    // Flip animation state (for stock -> waste)
    this.flipAnimations = [];
    
    // Waste slide animations (for old cards sliding left)
    this.wasteSlideAnimations = [];
    
    // Reveal flip animation (for tableau cards being revealed)
    this.revealFlipCard = null;
    this.revealFlipStartTime = 0;
    this.revealFlipDuration = 150; // Faster flip (was 250)
  }

  updateDimensions() {
    const screenWidth = this.canvas.clientWidth || this.canvas.width / (window.devicePixelRatio || 1);
    const screenHeight = this.canvas.clientHeight || this.canvas.height / (window.devicePixelRatio || 1);

    const dimensions = LayoutCalculator.calculateCardDimensions(
      screenWidth,
      screenHeight,
      this.config.visual
    );

    this.cardWidth = dimensions.cardWidth;
    this.cardHeight = dimensions.cardHeight;
    this.cardSpacing = dimensions.cardSpacing;
    this.stackOffset = dimensions.stackOffset;
    this.cardBorderRadius = dimensions.cardBorderRadius;
    this.margin = dimensions.margin;
  }

  calculateLayout() {
    this.updateDimensions();

    const canvasWidth = this.canvas.clientWidth || this.canvas.width / (window.devicePixelRatio || 1);
    const canvasHeight = this.canvas.clientHeight || this.canvas.height / (window.devicePixelRatio || 1);

    return LayoutCalculator.calculateLayout(
      canvasWidth,
      canvasHeight,
      {
        cardWidth: this.cardWidth,
        cardHeight: this.cardHeight,
        cardSpacing: this.cardSpacing
      },
      this.config.visual
    );
  }

  render(gameState) {
    const canvasWidth = this.canvas.clientWidth || this.canvas.width / (window.devicePixelRatio || 1);
    const canvasHeight = this.canvas.clientHeight || this.canvas.height / (window.devicePixelRatio || 1);

    this.ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Green felt background - always use asset
    const pattern = this.ctx.createPattern(this.assets.background, 'repeat');
    this.ctx.fillStyle = pattern;
    this.ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Radial gradient overlay (vignette effect) - always use asset
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'multiply';
    this.ctx.drawImage(this.assets.radialGradient, 0, 0, canvasWidth, canvasHeight);
    this.ctx.restore();

    this.renderDivider(canvasWidth, canvasHeight);
    this.renderFoundations(gameState);
    this.renderStockEmptySlot(gameState);
    this.renderStock(gameState);
    this.renderWaste(gameState);
    this.renderTableau(gameState);

    // Render dragged cards
    if (this.draggedCards) {
      this.renderDraggedCards();
    }

    // Render shaking card
    if (this.isShaking && this.shakeCards.length > 0) {
      this.renderShakingCard();
    }

    // Render waste slide animations BEFORE flip animations (so they appear below)
    if (this.wasteSlideAnimations.length > 0) {
      this.renderWasteSlideAnimations();
    }
    
    // Render flip animations (these will appear on top)
    if (this.flipAnimations.length > 0) {
      this.renderFlipAnimations();
    }
    
    // Render reveal flip animation
    if (this.revealFlipCard) {
      this.renderRevealFlip();
    }
  }

  renderStockEmptySlot(gameState) {
    const pos = this.layout.stock;
    // Always draw empty slot with refresh icon in background
    this.drawStockEmptySlot(pos.x, pos.y);
  }

  renderStock(gameState) {
    const pos = this.layout.stock;

    if (gameState.stock.length > 0) {
      // Calculate display count based on drawCount (e.g., 3 cards per visual stack)
      // This way, each time you draw 3 cards, one visual card disappears from the stack
      const drawCount = this.config.drawCount || 3;
      const cardsPerVisual = Math.ceil(gameState.stock.length / drawCount);
      const displayCount = Math.min(8, Math.max(1, cardsPerVisual)); // Max 8, min 1
      const stackOffset = 2; // 2px upward offset per card

      for (let i = 0; i < displayCount; i++) {
        const yOffset = -i * stackOffset; // Stack upward
        this.drawCardBack(pos.x, pos.y + yOffset);
      }
    }
  }

  drawStockEmptySlot(x, y) {
    // Use container with refresh icon for stock empty slot
    if (this.assets.container) {
      const padding = 1;
      this.draw9Slice(this.assets.container, x - padding, y - padding, this.cardWidth + padding * 2, this.cardHeight + padding * 2, 25);
    }

    // Show refresh icon
    if (this.assets.iconRefresh) {
      const iconSize = Math.floor(this.cardWidth * 0.4);
      const iconX = x + this.cardWidth / 2 - iconSize / 2;
      const iconY = y + this.cardHeight / 2 - iconSize / 2;
      this.ctx.save();
      this.ctx.globalAlpha = 0.3;
      this.ctx.drawImage(this.assets.iconRefresh, iconX, iconY, iconSize, iconSize);
      this.ctx.restore();
    }
  }

  renderWaste(gameState) {
    const pos = this.layout.waste;

    // Check if we're dragging from waste
    const isDraggingFromWaste = this.draggedCards && this.draggedCards.source.type === 'waste';

    // Check if we're shaking waste card
    const isShakingWaste =
      this.isShaking &&
      this.shakeSource &&
      this.shakeSource.type === 'waste';

    const wasteOverlap = Math.floor(this.cardWidth * this.config.visual.layout.wasteOverlapRatio);

    // Always draw the wide container in the background
    const wideWidth = this.cardWidth + wasteOverlap * 2;
    this.drawEmptySlot(pos.x, pos.y, null, wideWidth, false); // false = no 'A'

    if (gameState.waste.length === 0) {
      return;
    }

    // Show up to 3 cards, overlapping left to right
    const displayCount = Math.min(3, gameState.waste.length);
    const startIndex = gameState.waste.length - displayCount;

    for (let i = 0; i < displayCount; i++) {
      // Skip the top card if we're dragging it
      if (isDraggingFromWaste && i === displayCount - 1) {
        continue;
      }

      // Skip the top card if we're shaking it
      if (isShakingWaste && i === displayCount - 1) {
        continue;
      }

      const card = gameState.waste[startIndex + i];

      // Skip cards that are being flip animated
      const isFlipAnimating = this.flipAnimations.some(anim => anim.card === card);
      if (isFlipAnimating) {
        continue;
      }
      
      // Skip cards that are sliding left
      const isSliding = this.wasteSlideAnimations.some(anim => anim.card === card);
      if (isSliding) {
        continue;
      }

      const offsetX = i * wasteOverlap;

      // Draw shadow behind card for depth - always use asset
      this.ctx.save();
      this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
      const shadowScale = this.config.visual.theme.cards.shadowScale;
      const scaledWidth = this.cardWidth * shadowScale;
      const scaledHeight = this.cardHeight * shadowScale;
      const shadowX = pos.x + offsetX - (scaledWidth - this.cardWidth) / 2;
      const shadowY = pos.y - (scaledHeight - this.cardHeight) / 2;
      this.ctx.drawImage(this.assets.shadow, shadowX, shadowY, scaledWidth, scaledHeight);
      this.ctx.restore();

      this.drawCard(card, pos.x + offsetX, pos.y);
    }
  }

  renderDivider(canvasWidth, canvasHeight) {
    if (this.assets.divider) {
      const hudHeight = this.config.visual.layout.hudHeight;
      const dividerWidth = canvasWidth;
      const dividerX = (canvasWidth - dividerWidth) / 2;
      const dividerY = hudHeight;
      const dividerHeight = 10;
      
      this.ctx.save();
      this.ctx.globalAlpha = 1;
      this.ctx.drawImage(this.assets.divider, dividerX, dividerY, dividerWidth, dividerHeight);
      this.ctx.restore();
    }
  }

  renderFoundations(gameState) {
    for (let i = 0; i < 4; i++) {
      const pos = this.layout.foundations[i];
      const foundation = gameState.foundations[i];

      // Check if we're dragging from this foundation
      const isDraggingFromThisFoundation =
        this.draggedCards &&
        this.draggedCards.source.type === 'foundation' &&
        this.draggedCards.source.index === i;

      // Check if we're shaking this foundation
      const isShakingThisFoundation =
        this.isShaking &&
        this.shakeSource &&
        this.shakeSource.type === 'foundation' &&
        this.shakeSource.index === i;

      if (foundation.length === 0 || isDraggingFromThisFoundation || isShakingThisFoundation) {
        this.drawEmptySlot(pos.x, pos.y);
      } else {
        const topCard = foundation[foundation.length - 1];
        this.drawCard(topCard, pos.x, pos.y);
      }
    }
  }

  renderTableau(gameState) {
    for (let i = 0; i < 7; i++) {
      const pos = this.layout.tableau[i];
      const pile = gameState.tableau[i];

      // Check if we're dragging from this tableau pile
      const isDraggingFromThisPile =
        this.draggedCards &&
        this.draggedCards.source.type === 'tableau' &&
        this.draggedCards.source.index === i;

      // Check if we're shaking cards from this pile
      const isShakingFromThisPile =
        this.isShaking &&
        this.shakeSource &&
        this.shakeSource.type === 'tableau' &&
        this.shakeSource.index === i;

      // Always draw the background slot frame (using slotFrame asset)
      this.drawTableauSlot(pos.x, pos.y);

      if (pile.length === 0) {
        continue;
      }

      const dragStartIndex = isDraggingFromThisPile ? this.draggedCards.source.cardIndex : pile.length;
      const shakeStartIndex = isShakingFromThisPile ? this.shakeSource.cardIndex : pile.length;

      let cumulativeY = 0;
      for (let j = 0; j < pile.length; j++) {
        // Skip cards that are being dragged
        if (isDraggingFromThisPile && j >= dragStartIndex) {
          continue;
        }

        // Skip cards that are being shaken
        if (isShakingFromThisPile && j >= shakeStartIndex) {
          continue;
        }

        const card = pile[j];
        
        // Check if this card is being flip-revealed
        const isFlipping = this.revealFlipCard && this.revealFlipCard.card === card;
        if (isFlipping) {
          continue; // Skip rendering, will be rendered separately with flip animation
        }
        
        // Use config for card spacing
        const cardOffset = card.faceUp
          ? Math.floor(this.cardHeight * this.config.visual.theme.cards.faceUpOffsetRatio)
          : Math.floor(this.cardHeight * this.config.visual.theme.cards.faceDownOffsetRatio);

        const y = pos.y + cumulativeY;
        cumulativeY += cardOffset;

        // Draw shadow behind card for depth - always use asset
        this.ctx.save();
        this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
        const shadowScale = this.config.visual.theme.cards.shadowScale;
        const scaledWidth = this.cardWidth * shadowScale;
        const scaledHeight = this.cardHeight * shadowScale;
        const shadowX = pos.x - (scaledWidth - this.cardWidth) / 2;
        const shadowY = y - (scaledHeight - this.cardHeight) / 2;
        this.ctx.drawImage(this.assets.shadow, shadowX, shadowY, scaledWidth, scaledHeight);
        this.ctx.restore();

        this.drawCard(card, pos.x, y);
      }
    }
  }

  renderDraggedCards() {
    if (!this.draggedCards) return;
    
    // Calculate lift effect progress
    let liftProgress = this.dragLiftProgress;
    if (!this.isAnimating && this.dragLiftStartTime) {
      const elapsed = Date.now() - this.dragLiftStartTime;
      liftProgress = Math.min(elapsed / this.dragLiftDuration, 1);
      this.dragLiftProgress = liftProgress;
    } else if (this.isAnimating) {
      // Animate back down during snap animation
      const elapsed = Date.now() - this.animationStartTime;
      const snapProgress = Math.min(elapsed / this.animationDuration, 1);
      liftProgress = 1 - snapProgress; // Reverse: 1 -> 0
    }
    
    // Ease out lift
    const easedLift = 1 - Math.pow(1 - liftProgress, 3);
    
    // Lift effect values
    const liftOffset = easedLift * 8; // 8px upward
    const scaleBoost = 1 + (easedLift * 0.08); // 8% bigger

    let cumulativeY = 0;
    for (let i = 0; i < this.draggedCards.cards.length; i++) {
      const card = this.draggedCards.cards[i];
      const baseX = this.draggedCards.x + this.dragOffset.x;
      const baseY = this.draggedCards.y + this.dragOffset.y + cumulativeY - liftOffset;
      
      // Original card position without scale
      const originalCardCenterX = baseX + this.cardWidth / 2;
      const originalCardCenterY = baseY + this.cardHeight / 2;
      
      // Card dimensions with scale
      const scaledWidth = this.cardWidth * scaleBoost;
      const scaledHeight = this.cardHeight * scaleBoost;
      
      // Card position with scale applied
      const x = originalCardCenterX - scaledWidth / 2;
      const y = originalCardCenterY - scaledHeight / 2;

      // Draw original shadow (same size as card, exactly behind it)
      this.ctx.save();
      this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
      // Shadow uses config shadowScale, same as normal cards
      const shadowScale = this.config.visual.theme.cards.shadowScale;
      const originalShadowWidth = scaledWidth * shadowScale;
      const originalShadowHeight = scaledHeight * shadowScale;
      // Shadow at exact card position
      const originalShadowX = originalCardCenterX - originalShadowWidth / 2 - easedLift * 2;
      const originalShadowY = originalCardCenterY - originalShadowHeight / 2 - easedLift * 2;
      this.ctx.drawImage(this.assets.shadow, originalShadowX, originalShadowY, originalShadowWidth, originalShadowHeight);
      this.ctx.restore();
      
      // Draw additional lift shadow (bigger and offset)
      if (easedLift > 0) {
        this.ctx.save();
        this.ctx.globalAlpha = 0.15 * easedLift; // Subtle shadow
        const liftShadowScale = 1.2; // Bigger
        const liftShadowWidth = scaledWidth * liftShadowScale;
        const liftShadowHeight = scaledHeight * liftShadowScale;
        const liftShadowX = x - (liftShadowWidth - scaledWidth) / 2 + (easedLift * 6); // Offset right
        const liftShadowY = y - (liftShadowHeight - scaledHeight) / 2 + (easedLift * 6); // Offset down
        this.ctx.drawImage(this.assets.shadow, liftShadowX, liftShadowY, liftShadowWidth, liftShadowHeight);
        this.ctx.restore();
      }

      // Draw card with scale
      this.ctx.save();
      this.ctx.translate(originalCardCenterX, originalCardCenterY);
      this.ctx.scale(scaleBoost, scaleBoost);
      this.ctx.translate(-originalCardCenterX, -originalCardCenterY);
      this.drawCard(card, x, y);
      this.ctx.restore();

      // Add offset for next card based on face-up/face-down status
      const cardOffset = card.faceUp
        ? Math.floor(this.cardHeight * this.config.visual.theme.cards.faceUpOffsetRatio)
        : Math.floor(this.cardHeight * this.config.visual.theme.cards.faceDownOffsetRatio);
      cumulativeY += cardOffset * scaleBoost;
    }
  }

  drawCard(card, x, y) {
    if (!card.faceUp) {
      this.drawCardBack(x, y);
      return;
    }

    // Use card front asset directly - always available
    this.ctx.drawImage(this.assets.cardFront, x, y, this.cardWidth, this.cardHeight);

    // Get rank and suit images
    const rankImage = this.getRankImage(card.rank, card.color);
    const suitImage = this.getSuitImage(card.suit);

    const rankPadding = this.cardWidth * 0.07;

    // TOP-LEFT CORNER: Only rank (no suit)
    const cornerRankHeight = Math.max(12, Math.floor(this.cardWidth * 0.35));
    const aspectRatio = rankImage.width / rankImage.height;
    const cornerRankWidth = cornerRankHeight * aspectRatio;
    this.ctx.drawImage(rankImage, x + rankPadding*1.3, y + rankPadding, cornerRankWidth, cornerRankHeight);

    // TOP-RIGHT CORNER: Only suit (no rank)
    const cornerSuitSize = Math.max(12, Math.floor(this.cardWidth * 0.4));
    this.ctx.drawImage(suitImage, x + this.cardWidth - rankPadding/2 - cornerSuitSize, y + rankPadding/2, cornerSuitSize, cornerSuitSize);

    // CENTER: LARGE RANK - positioned lower in the empty space
    const centerRankHeight = Math.floor(this.cardWidth * 0.6);
    const centerAspectRatio = rankImage.width / rankImage.height;
    const centerRankWidth = centerRankHeight * centerAspectRatio;
    const centerX = x + this.cardWidth / 2 - centerRankWidth / 2;
    const centerY = y + this.cardHeight / 2 + Math.floor(this.cardHeight * 0.13) - centerRankHeight / 2;
    this.ctx.drawImage(rankImage, centerX, centerY, centerRankWidth, centerRankHeight);

    // NO BOTTOM CORNERS (Diamond card style)
  }

  drawRoundedRect(x, y, width, height, radius) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.arcTo(x + width, y, x + width, y + radius, radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.arcTo(x, y + height, x, y + height - radius, radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.arcTo(x, y, x + radius, y, radius);
    this.ctx.closePath();
  }

  drawCardBack(x, y) {
    // Always use card back asset
    const aspectRatio = this.assets.cardBack.height / this.assets.cardBack.width;
    const height = this.cardWidth * aspectRatio;
    this.ctx.drawImage(this.assets.cardBack, x, y, this.cardWidth, height);
  }

  drawEmptySlot(x, y, suit = null, customWidth = null) {
    const width = customWidth || this.cardWidth;
    
    // Use 9-slice container if available
    if (this.assets.container) {
      // Larger padding makes corners appear smaller relative to card
      const padding = 1;
      this.draw9Slice(this.assets.container, x - padding, y - padding, width + padding * 2, this.cardHeight + padding * 2, 25);
    } else {
      // Debug: log if container is missing
      console.log('Container asset missing, using fallback');
      // Fallback to old style
      const colors = this.config.visual.theme.colors;
      this.ctx.fillStyle = colors.emptySlot;
      this.drawRoundedRect(x, y, width, this.cardHeight, this.cardBorderRadius);
      this.ctx.fill();
      this.ctx.strokeStyle = colors.emptySlotBorder;
      this.ctx.lineWidth = 2;
      this.drawRoundedRect(x + 1, y + 1, width - 2, this.cardHeight - 2, this.cardBorderRadius - 1);
      this.ctx.stroke();
    }

    // Show white "A" rank image only for foundation slots (not for wide waste slot)
    if (this.assets.rankWhite1 && !customWidth) {
      const rankImage = this.assets.rankWhite1;
      const rankHeight = Math.max(24, Math.floor(this.cardWidth * 0.5));
      const aspectRatio = rankImage.width / rankImage.height;
      const rankWidth = rankHeight * aspectRatio;
      const rankX = x + this.cardWidth / 2 - rankWidth / 2;
      const rankY = y + this.cardHeight / 2 - rankHeight / 2;
      this.ctx.save();
      this.ctx.globalAlpha = 0.1;
      this.ctx.drawImage(rankImage, rankX, rankY, rankWidth, rankHeight);
      this.ctx.restore();
    }
  }

  drawTableauSlot(x, y) {
   
      this.ctx.save();
      // Draw slotFrame with reduced opacity
      this.ctx.globalAlpha = 0.1;
      this.ctx.drawImage(this.assets.slotFrame, x, y, this.cardWidth, this.cardHeight);
      // Restore context to not affect other renders
      this.ctx.restore();
    
  }

  draw9Slice(image, x, y, width, height, sliceSize) {
    // 9-slice scaling: corners stay same size, edges and center stretch
    const sw = image.width;
    const sh = image.height;
    
    // Global scale factor for the entire border (makes it thinner overall)
    const scaleFactor = 0.4;
    const scaledSliceSize = sliceSize * scaleFactor;
    
    // Draw 9 parts: 4 corners (scaled), 4 edges (scaled), 1 center
    // Top-left corner
    this.ctx.drawImage(image, 0, 0, sliceSize, sliceSize, x, y, scaledSliceSize, scaledSliceSize);
    
    // Top-right corner
    this.ctx.drawImage(image, sw - sliceSize, 0, sliceSize, sliceSize, x + width - scaledSliceSize, y, scaledSliceSize, scaledSliceSize);
    
    // Bottom-left corner
    this.ctx.drawImage(image, 0, sh - sliceSize, sliceSize, sliceSize, x, y + height - scaledSliceSize, scaledSliceSize, scaledSliceSize);
    
    // Bottom-right corner
    this.ctx.drawImage(image, sw - sliceSize, sh - sliceSize, sliceSize, sliceSize, x + width - scaledSliceSize, y + height - scaledSliceSize, scaledSliceSize, scaledSliceSize);
    
    // Top edge (scaled thickness)
    this.ctx.drawImage(image, sliceSize, 0, sw - 2 * sliceSize, sliceSize, x + scaledSliceSize, y, width - 2 * scaledSliceSize, scaledSliceSize);
    
    // Bottom edge (scaled thickness)
    this.ctx.drawImage(image, sliceSize, sh - sliceSize, sw - 2 * sliceSize, sliceSize, x + scaledSliceSize, y + height - scaledSliceSize, width - 2 * scaledSliceSize, scaledSliceSize);
    
    // Left edge (scaled thickness)
    this.ctx.drawImage(image, 0, sliceSize, sliceSize, sh - 2 * sliceSize, x, y + scaledSliceSize, scaledSliceSize, height - 2 * scaledSliceSize);
    
    // Right edge (scaled thickness)
    this.ctx.drawImage(image, sw - sliceSize, sliceSize, sliceSize, sh - 2 * sliceSize, x + width - scaledSliceSize, y + scaledSliceSize, scaledSliceSize, height - 2 * scaledSliceSize);
    
    // Center (adjusted for scaled borders)
    this.ctx.drawImage(image, sliceSize, sliceSize, sw - 2 * sliceSize, sh - 2 * sliceSize, x + scaledSliceSize, y + scaledSliceSize, width - 2 * scaledSliceSize, height - 2 * scaledSliceSize);
  }

  getSuitSymbol(suit) {
    const symbols = {
      'H': '♥',
      'D': '♦',
      'C': '♣',
      'S': '♠'
    };
    return symbols[suit] || suit;
  }

  getRankImage(rank, color) {
    const colorPrefix = color === 'red' ? 'Red' : 'Black';
    // Map rank to number: A=1, J=11, Q=12, K=13
    const rankMap = {
      'A': '1',
      '2': '2', '3': '3', '4': '4', '5': '5',
      '6': '6', '7': '7', '8': '8', '9': '9', '10': '10',
      'J': '11',
      'Q': '12',
      'K': '13'
    };
    const rankNumber = rankMap[rank];
    const assetKey = `rank${colorPrefix}${rankNumber}`;
    return this.assets[assetKey];
  }

  getSuitImage(suit) {
    const suitMap = {
      'H': 'suitH',
      'D': 'suitD',
      'C': 'suitC',
      'S': 'suitS'
    };
    const assetKey = suitMap[suit];
    return this.assets[assetKey];
  }

  setDraggedCards(cards, x, y, source) {
    this.draggedCards = {
      cards,
      x,
      y,
      source,
      originalX: x,
      originalY: y
    };
    
    // Start lift animation
    this.dragLiftProgress = 0;
    this.dragLiftStartTime = Date.now();
  }

  updateDragPosition(x, y) {
    if (this.draggedCards && !this.isAnimating) {
      this.dragOffset = { x, y };
    }
  }

  clearDraggedCards() {
    this.draggedCards = null;
    this.dragOffset = { x: 0, y: 0 };
    this.isAnimating = false;
    this.dragLiftProgress = 0;
  }

  startSnapBackAnimation(onComplete) {
    if (!this.draggedCards) return;

    this.isAnimating = true;
    this.animationStartTime = Date.now();
    this.snapBackStartOffset = { ...this.dragOffset };
    this.snapBackTargetOffset = { x: 0, y: 0 };
    this.onSnapBackComplete = onComplete;
  }

  startSnapToAnimation(targetPos, onComplete) {
    if (!this.draggedCards) return;

    this.isAnimating = true;
    this.animationStartTime = Date.now();
    this.snapBackStartOffset = { ...this.dragOffset };

    // Calculate target offset from current dragged card position
    const targetOffsetX = targetPos.x - this.draggedCards.x;
    const targetOffsetY = targetPos.y - this.draggedCards.y;
    this.snapBackTargetOffset = { x: targetOffsetX, y: targetOffsetY };
    this.onSnapBackComplete = onComplete;
  }

  updateSnapBackAnimation() {
    if (!this.isAnimating || !this.draggedCards) return false;

    const elapsed = Date.now() - this.animationStartTime;
    const progress = Math.min(elapsed / this.animationDuration, 1);

    // Ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);

    // Interpolate from start offset to target offset
    this.dragOffset.x = this.snapBackStartOffset.x + (this.snapBackTargetOffset.x - this.snapBackStartOffset.x) * eased;
    this.dragOffset.y = this.snapBackStartOffset.y + (this.snapBackTargetOffset.y - this.snapBackStartOffset.y) * eased;

    if (progress >= 1) {
      this.isAnimating = false;
      const callback = this.onSnapBackComplete;
      this.onSnapBackComplete = null;
      if (callback) {
        callback();
      }
      return true; // Animation complete
    }

    return false; // Animation still running
  }

  updateSnapToAnimation() {
    // Same as updateSnapBackAnimation - they use the same mechanism
    return this.updateSnapBackAnimation();
  }

  getClickTarget(x, y, gameState) {
    if (this.isPointInRect(x, y, this.layout.stock.x, this.layout.stock.y, this.cardWidth, this.cardHeight)) {
      return { type: 'stock' };
    }

    const wastePos = this.layout.waste;
    if (this.isPointInRect(x, y, wastePos.x, wastePos.y, this.cardWidth + 40, this.cardHeight)) {
      return { type: 'waste' };
    }

    for (let i = 0; i < 4; i++) {
      const pos = this.layout.foundations[i];
      if (this.isPointInRect(x, y, pos.x, pos.y, this.cardWidth, this.cardHeight)) {
        return { type: 'foundation', index: i };
      }
    }

    for (let i = 0; i < 7; i++) {
      const pos = this.layout.tableau[i];
      const pile = gameState ? gameState.tableau[i] : [];

      if (!pile || pile.length === 0) {
        // Empty pile - only check the slot itself
        if (this.isPointInRect(x, y, pos.x, pos.y, this.cardWidth, this.cardHeight)) {
          return { type: 'tableau', index: i, cardIndex: -1 };
        }
        continue;
      }

      // Calculate total pile height using actual card offsets
      let totalHeight = this.cardHeight;
      for (let j = 0; j < pile.length - 1; j++) {
        const card = pile[j];
        const cardOffset = card.faceUp
          ? Math.floor(this.cardHeight * this.config.visual.theme.cards.faceUpOffsetRatio)
          : Math.floor(this.cardHeight * this.config.visual.theme.cards.faceDownOffsetRatio);
        totalHeight += cardOffset;
      }

      if (this.isPointInRect(x, y, pos.x, pos.y, this.cardWidth, totalHeight)) {
        // Find which card was clicked by calculating cumulative positions
        let cumulativeY = 0;
        let cardIndex = 0;

        for (let j = 0; j < pile.length; j++) {
          const cardOffset = pile[j].faceUp
            ? Math.floor(this.cardHeight * this.config.visual.theme.cards.faceUpOffsetRatio)
            : Math.floor(this.cardHeight * this.config.visual.theme.cards.faceDownOffsetRatio);

          const cardY = pos.y + cumulativeY;
          const nextY = (j === pile.length - 1) ? cardY + this.cardHeight : pos.y + cumulativeY + cardOffset;

          if (y >= cardY && y < nextY) {
            cardIndex = j;
            break;
          }

          cumulativeY += cardOffset;
          cardIndex = j + 1; // Default to next card if we're between cards
        }

        // Make sure we don't go beyond the pile
        cardIndex = Math.min(cardIndex, pile.length - 1);

        return { type: 'tableau', index: i, cardIndex: Math.max(0, cardIndex) };
      }
    }

    return null;
  }

  getTableauPileFromRenderer() {
    return null;
  }

  isPointInRect(px, py, x, y, width, height) {
    return px >= x && px <= x + width && py >= y && py <= y + height;
  }

  startShakeAnimation(x, y, cards, source) {
    this.isShaking = true;
    this.shakeStartTime = Date.now();
    this.shakeBaseX = x;
    this.shakeBaseY = y;
    this.shakeCards = Array.isArray(cards) ? cards : [cards];
    this.shakeSource = source;

    // Auto-end shake after duration
    setTimeout(() => {
      this.isShaking = false;
      this.shakeCards = [];
      this.shakeSource = null;
    }, this.shakeDuration);
  }

  renderShakingCard() {
    if (this.shakeCards.length === 0) return;

    const elapsed = Date.now() - this.shakeStartTime;
    const progress = Math.min(elapsed / this.shakeDuration, 1);

    // Shake pattern: left-right-left with easing
    const shakeAmplitude = this.config.visual.animations.shakeAmplitude;
    const frequency = this.config.visual.animations.shakeFrequency;
    const shake = Math.sin(progress * Math.PI * frequency) * shakeAmplitude * (1 - progress);

    const baseX = this.shakeBaseX + shake;
    const baseY = this.shakeBaseY;

    // Draw all shaking cards with proper spacing
    let cumulativeY = 0;
    for (let i = 0; i < this.shakeCards.length; i++) {
      const card = this.shakeCards[i];
      const x = baseX;
      const y = baseY + cumulativeY;

      // Draw shadow - always use asset
      this.ctx.save();
      this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
      const shadowScale = this.config.visual.theme.cards.shadowScale;
      const scaledWidth = this.cardWidth * shadowScale;
      const scaledHeight = this.cardHeight * shadowScale;
      const shadowX = x - (scaledWidth - this.cardWidth) / 2;
      const shadowY = y - (scaledHeight - this.cardHeight) / 2;
      this.ctx.drawImage(this.assets.shadow, shadowX, shadowY, scaledWidth, scaledHeight);
      this.ctx.restore();

      // Draw card
      this.drawCard(card, x, y);

      // Add offset for next card
      const cardOffset = card.faceUp
        ? Math.floor(this.cardHeight * this.config.visual.theme.cards.faceUpOffsetRatio)
        : Math.floor(this.cardHeight * this.config.visual.theme.cards.faceDownOffsetRatio);
      cumulativeY += cardOffset;
    }
  }

  startFlipAnimation(cards, delay = 0, currentWasteLength = 0, stockLength = 0, oldWasteCards = []) {
    if (!this.layout.stock || !this.layout.waste) return;

    const stockPos = this.layout.stock;
    const wastePos = this.layout.waste;
    const wasteOverlap = Math.floor(this.cardWidth * this.config.visual.layout.wasteOverlapRatio);
    
    // Start slide animation for old waste cards (2nd and 3rd cards slide to 1st position)
    if (oldWasteCards && oldWasteCards.length > 1) {
      const firstCardX = wastePos.x; // Position of first card
      // Skip first card (index 0), animate 2nd and 3rd cards
      for (let i = 1; i < oldWasteCards.length; i++) {
        const currentX = wastePos.x + i * wasteOverlap;
        this.wasteSlideAnimations.push({
          card: oldWasteCards[i],
          startX: currentX,
          endX: firstCardX, // Slide to first card's position
          y: wastePos.y,
          startTime: Date.now(),
          duration: this.animationDuration // Slower slide
        });
      }
    }

    // Calculate stock's top card position (after drawing these cards)
    const drawCount = this.config.drawCount || 3;
    const stockAfterDraw = stockLength - cards.length;
    const cardsPerVisual = Math.ceil(stockAfterDraw / drawCount);
    const displayCount = Math.min(8, Math.max(1, cardsPerVisual));
    const stackOffset = 2;
    const topCardYOffset = -(displayCount - 1) * stackOffset;
    const stockTopY = stockPos.y + topCardYOffset;

    // Calculate how many cards will be visible in waste (max 3)
    const totalWasteCards = currentWasteLength;
    const wasteDisplayCount = Math.min(3, totalWasteCards);
    const startIndex = Math.max(0, totalWasteCards - wasteDisplayCount);

    cards.forEach((card, index) => {
      // Position relative to visible waste cards
      const cardGlobalIndex = totalWasteCards - cards.length + index;
      const visibleIndex = cardGlobalIndex - startIndex;

      // Only calculate position if this card will be visible
      const finalX = wastePos.x + Math.max(0, visibleIndex) * wasteOverlap;
      const finalY = wastePos.y;

      this.flipAnimations.push({
        type: 'waste',
        card: card,
        startX: stockPos.x,
        startY: stockTopY,
        endX: finalX,
        endY: finalY,
        startTime: Date.now() + delay * index,
        duration: this.animationDuration,
        flipProgress: 0
      });
    });
  }

  renderFlipAnimations() {
    const now = Date.now();
    const completedIndices = [];
    const flipDuration = this.config.visual?.animations?.flipDuration || 150;

    this.flipAnimations.forEach((anim, index) => {
      const elapsed = now - anim.startTime;
      if (elapsed < 0) return; // Not started yet

      // Movement progress (uses full duration)
      const movementProgress = Math.min(elapsed / anim.duration, 1);
      const easeProgress = 1 - Math.pow(1 - movementProgress, 3);

      // Flip progress (uses shorter flipDuration)
      const flipElapsed = Math.min(elapsed, flipDuration);
      const flipProgress = (flipElapsed / flipDuration) * Math.PI; // 0 to PI, but faster

      // Calculate current position
      const currentX = anim.startX + (anim.endX - anim.startX) * easeProgress;
      const currentY = anim.startY + (anim.endY - anim.startY) * easeProgress;

      // Flip effect: scale width based on flip progress
      const scaleX = Math.abs(Math.cos(flipProgress));

      // Draw shadow
      this.ctx.save();
      this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
      const shadowScale = this.config.visual.theme.cards.shadowScale;
      const scaledWidth = this.cardWidth * shadowScale;
      const scaledHeight = this.cardHeight * shadowScale;
      const shadowX = currentX - (scaledWidth - this.cardWidth) / 2;
      const shadowY = currentY - (scaledHeight - this.cardHeight) / 2;
      this.ctx.drawImage(this.assets.shadow, shadowX, shadowY, scaledWidth, scaledHeight);
      this.ctx.restore();

      // Draw card with flip effect
      this.ctx.save();
      this.ctx.translate(currentX + this.cardWidth / 2, currentY + this.cardHeight / 2);
      this.ctx.scale(scaleX, 1);
      this.ctx.translate(-this.cardWidth / 2, -this.cardHeight / 2);

      // Show back during first half, front during second half
      if (flipProgress < Math.PI / 2) {
        this.drawCardBack(0, 0);
      } else {
        this.drawCard(anim.card, 0, 0);
      }

      this.ctx.restore();

      if (movementProgress >= 1) {
        completedIndices.push(index);
      }
    });

    // Remove completed animations
    for (let i = completedIndices.length - 1; i >= 0; i--) {
      this.flipAnimations.splice(completedIndices[i], 1);
    }
  }

  renderWasteSlideAnimations() {
    const now = Date.now();
    const completedIndices = [];

    this.wasteSlideAnimations.forEach((anim, index) => {
      const elapsed = now - anim.startTime;
      const progress = Math.min(elapsed / anim.duration, 1);
      
      // Ease out for smooth deceleration
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      
      // Calculate current position (sliding left to first card position)
      const currentX = anim.startX + (anim.endX - anim.startX) * easeProgress;
      
      // Draw shadow
      this.ctx.save();
      this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
      const shadowScale = this.config.visual.theme.cards.shadowScale;
      const scaledWidth = this.cardWidth * shadowScale;
      const scaledHeight = this.cardHeight * shadowScale;
      const shadowX = currentX - (scaledWidth - this.cardWidth) / 2;
      const shadowY = anim.y - (scaledHeight - this.cardHeight) / 2;
      this.ctx.drawImage(this.assets.shadow, shadowX, shadowY, scaledWidth, scaledHeight);
      this.ctx.restore();
      
      // Draw card
      this.drawCard(anim.card, currentX, anim.y);
      
      if (progress >= 1) {
        completedIndices.push(index);
      }
    });
    
    // Remove completed animations
    for (let i = completedIndices.length - 1; i >= 0; i--) {
      this.wasteSlideAnimations.splice(completedIndices[i], 1);
    }
  }

  startRevealFlipAnimation(card, tableauIndex, gameState) {
    if (!card || !gameState) return;
    
    // Card is already flipped by GameState.moveCard, so set it back to face-down for animation
    card.faceUp = false;
    
    // Calculate card position
    const pos = this.layout.tableau[tableauIndex];
    const pile = gameState.tableau[tableauIndex];
    const cardIndex = pile.indexOf(card);
    
    if (cardIndex === -1) return;
    
    let cumulativeY = 0;
    for (let j = 0; j < cardIndex; j++) {
      const c = pile[j];
      const cardOffset = c.faceUp
        ? Math.floor(this.cardHeight * this.config.visual.theme.cards.faceUpOffsetRatio)
        : Math.floor(this.cardHeight * this.config.visual.theme.cards.faceDownOffsetRatio);
      cumulativeY += cardOffset;
    }
    
    this.revealFlipCard = {
      card: card,
      x: pos.x,
      y: pos.y + cumulativeY,
      flipped: false
    };
    this.revealFlipStartTime = Date.now();
  }

  renderRevealFlip() {
    if (!this.revealFlipCard) return;
    
    const elapsed = Date.now() - this.revealFlipStartTime;
    const progress = Math.min(elapsed / this.revealFlipDuration, 1);
    
    // Scale from 1 -> 0 -> 1
    const scaleX = Math.abs(Math.cos(progress * Math.PI));
    
    // Flip card at halfway point (when scale is ~0)
    if (progress >= 0.5 && !this.revealFlipCard.flipped) {
      this.revealFlipCard.card.faceUp = true;
      this.revealFlipCard.flipped = true;
    }
    
    const x = this.revealFlipCard.x;
    const y = this.revealFlipCard.y;
    
    // Draw shadow
    this.ctx.save();
    this.ctx.globalAlpha = this.config.visual.theme.cards.shadowAlpha;
    const shadowScale = this.config.visual.theme.cards.shadowScale;
    const scaledWidth = this.cardWidth * shadowScale;
    const scaledHeight = this.cardHeight * shadowScale;
    const shadowX = x - (scaledWidth - this.cardWidth) / 2;
    const shadowY = y - (scaledHeight - this.cardHeight) / 2;
    this.ctx.drawImage(this.assets.shadow, shadowX, shadowY, scaledWidth, scaledHeight);
    this.ctx.restore();
    
    // Draw card with flip effect
    this.ctx.save();
    this.ctx.translate(x + this.cardWidth / 2, y + this.cardHeight / 2);
    this.ctx.scale(scaleX, 1);
    this.ctx.translate(-this.cardWidth / 2, -this.cardHeight / 2);
    
    this.drawCard(this.revealFlipCard.card, 0, 0);
    
    this.ctx.restore();
    
    // Animation complete
    if (progress >= 1) {
      this.revealFlipCard = null;
    }
  }
}

export default Renderer;
