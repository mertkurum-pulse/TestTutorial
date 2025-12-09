import GameRules from './GameRules.js';
import Constants from '../config/Constants.js';

/**
 * InputHandler
 * Handles all user input (mouse, touch) and drag-and-drop interactions
 */
class InputHandler {
  constructor(canvas, gameState, renderer, onStateChange) {
    this.canvas = canvas;
    this.gameState = gameState;
    this.renderer = renderer;
    this.onStateChange = onStateChange;

    this.isDragging = false;
    this.dragSource = null;
    this.dragCardIndex = null;
    this.dragStartPos = { x: 0, y: 0 };
    this.lastTouchPos = { x: 0, y: 0 };

    // Tap detection
    this.pointerDownTime = 0;
    this.pointerDownPos = { x: 0, y: 0 };
    this.tapTimeThreshold = Constants.INPUT.TAP_TIME_THRESHOLD;
    this.hasMoved = false;
    this.pendingDragTarget = null; // Store drag candidate until movement threshold exceeded

    this.setupEventListeners();
  }

  getDragThreshold() {
    // Use config ratio of card width as threshold - scales with screen size
    return this.renderer.cardWidth * Constants.INPUT.DRAG_THRESHOLD_RATIO;
  }

  setupEventListeners() {
    this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
    this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
    this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
    this.canvas.addEventListener('mouseleave', this.handleMouseLeave.bind(this));

    this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
    this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));
    this.canvas.addEventListener('touchcancel', this.handleTouchCancel.bind(this));
  }

  getCanvasCoordinates(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    // Return CSS coordinates (not physical canvas pixels)
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  handleMouseDown(e) {
    const pos = this.getCanvasCoordinates(e.clientX, e.clientY);
    this.handlePointerDown(pos.x, pos.y);
  }

  handleMouseMove(e) {
    const pos = this.getCanvasCoordinates(e.clientX, e.clientY);
    this.handlePointerMove(pos.x, pos.y);
  }

  handleMouseUp(e) {
    const pos = this.getCanvasCoordinates(e.clientX, e.clientY);
    this.handlePointerUp(pos.x, pos.y);
  }

  handleMouseLeave(e) {
    this.cancelDrag();
  }

  handleTouchStart(e) {
    e.preventDefault();
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const pos = this.getCanvasCoordinates(touch.clientX, touch.clientY);
      this.lastTouchPos = pos;
      this.handlePointerDown(pos.x, pos.y);
    }
  }

  handleTouchMove(e) {
    e.preventDefault();
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const pos = this.getCanvasCoordinates(touch.clientX, touch.clientY);
      this.lastTouchPos = pos;
      this.handlePointerMove(pos.x, pos.y);
    }
  }

  handleTouchEnd(e) {
    e.preventDefault();
    this.handlePointerUp(this.lastTouchPos.x, this.lastTouchPos.y);
  }

  handleTouchCancel(e) {
    this.cancelDrag();
  }

  handlePointerDown(x, y) {
    this.pointerDownTime = Date.now();
    this.pointerDownPos = { x, y };
    this.hasMoved = false;
    this.pendingDragTarget = null;
    
    const target = this.renderer.getClickTarget(x, y, this.gameState);

    if (!target) return;

    // Stock is instant click, not draggable
    if (target.type === 'stock') {
      const stockLengthBefore = this.gameState.stock.length;
      
      // Save current waste cards before drawing (for slide animation)
      const wasteDisplayCount = Math.min(3, this.gameState.waste.length);
      const wasteStartIndex = Math.max(0, this.gameState.waste.length - wasteDisplayCount);
      const oldWasteCards = this.gameState.waste.slice(wasteStartIndex);
      
      const drawnCards = this.gameState.drawFromStock();
      if (drawnCards && drawnCards.length > 0) {
        // Start flip animation with configurable delay between each card
        const flipDelay = this.gameState.config.visual?.animations?.flipDelay || 80;
        this.renderer.startFlipAnimation(
          drawnCards,
          flipDelay,
          this.gameState.waste.length,
          stockLengthBefore,
          oldWasteCards // Pass old cards for slide animation
        );
      }
      this.onStateChange();
      return;
    }

    // Store potential drag target, but don't start drag yet
    if (target.type === 'waste') {
      if (this.gameState.waste.length > 0) {
        this.pendingDragTarget = { target, x, y, cardIndex: null };
      }
      return;
    }

    if (target.type === 'tableau') {
      const pile = this.gameState.tableau[target.index];
      if (pile.length > 0) {
        let cardIndex = target.cardIndex;

        for (let i = cardIndex; i >= 0; i--) {
          if (pile[i].faceUp) {
            cardIndex = i;
            break;
          }
        }

        if (cardIndex >= 0 && pile[cardIndex].faceUp) {
          this.pendingDragTarget = { target, x, y, cardIndex };
        }
      }
      return;
    }

    if (target.type === 'foundation') {
      const foundation = this.gameState.foundations[target.index];
      if (foundation.length > 0) {
        this.pendingDragTarget = { target, x, y, cardIndex: null };
      }
      return;
    }
  }

  handlePointerMove(x, y) {
    // Check if moved beyond threshold
    if (!this.hasMoved) {
      const dx = x - this.pointerDownPos.x;
      const dy = y - this.pointerDownPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const threshold = this.getDragThreshold();
      if (distance > threshold) {
        this.hasMoved = true;
        
        // Now that we've moved, start the drag if we have a pending target
        if (this.pendingDragTarget && !this.isDragging) {
          const { target, x: startX, y: startY, cardIndex } = this.pendingDragTarget;
          this.startDrag(target, startX, startY, cardIndex);
          this.pendingDragTarget = null;
        }
      }
    }
    
    if (this.isDragging && this.dragSource) {
      const deltaX = x - this.dragStartPos.x;
      const deltaY = y - this.dragStartPos.y;
      this.renderer.updateDragPosition(deltaX, deltaY);
      // Don't call onStateChange during drag - game loop already renders every frame
    }
  }

  handlePointerUp(x, y) {
    const timeSinceDown = Date.now() - this.pointerDownTime;
    const isTap = !this.hasMoved && timeSinceDown < this.tapTimeThreshold;
    
    // If this is a tap (not a drag), try auto-move
    if (isTap) {
      // Even if we have a pending drag, treat as tap if we didn't move
      this.handleTap(x, y);
      this.pendingDragTarget = null;
      return;
    }
    
    // Clear pending drag if we're not actually dragging
    if (!this.isDragging) {
      this.pendingDragTarget = null;
      return;
    }
    
    // Otherwise handle as drag
    if (!this.dragSource) return;

    // First, try to find best drop target by intersection
    let target = this.findBestDropTarget();
    
    // If no intersection found, use mouse position as fallback
    if (!target) {
      target = this.renderer.getClickTarget(x, y, this.gameState);
    }
    
    let isValidMove = false;

    if (target && this.isValidDropTarget(target)) {
      // Check if move is valid WITHOUT executing it yet
      isValidMove = GameRules.canMove(
        this.gameState,
        this.dragSource,
        target,
        this.dragCardIndex
      );

      if (isValidMove) {
        // Valid move - animate card to target position, THEN execute move
        const targetPos = this.getTargetPosition(target);
        const dragSource = this.dragSource;
        const dragCardIndex = this.dragCardIndex;
        
        this.renderer.startSnapToAnimation(targetPos, () => {
          // Execute move after animation completes
          const revealedCard = GameRules.executeMove(
            this.gameState,
            dragSource,
            target,
            dragCardIndex
          );
          
          this.cancelDrag();
          this.onStateChange();

          if (this.gameState.canAutoCollect()) {
            setTimeout(() => {
              this.gameState.autoCollect();
              this.onStateChange();
            }, 300);
          }

          this.gameState.checkWin();
        });
        
        // Start snap animation
        this.animateSnapTo(() => {
          // Start flip animation immediately when snap starts (if a card will be revealed)
          // Only check for tableau reveals
          if (dragSource.type === 'tableau') {
            const pile = this.gameState.tableau[dragSource.index];
            const moveFromIndex = dragCardIndex !== null ? dragCardIndex : pile.length - 1;
            const remainingTopIndex = moveFromIndex - 1;
            
            if (remainingTopIndex >= 0 && pile[remainingTopIndex] && !pile[remainingTopIndex].faceUp) {
              const cardThatWillBeRevealed = pile[remainingTopIndex];
              // Start flip animation immediately
              setTimeout(() => {
                this.renderer.startRevealFlipAnimation(cardThatWillBeRevealed, dragSource.index, this.gameState);
              }, 100); // Small delay so move animation starts first
            }
          }
        });
        return;
      }
    }

    // Invalid drop - animate card back to original position
    this.renderer.startSnapBackAnimation(() => {
      this.cancelDrag();
      this.onStateChange();
    });

    // Continue rendering during animation
    this.animateSnapBack();
  }

  animateSnapBack() {
    const animate = () => {
      const isComplete = this.renderer.updateSnapBackAnimation();
      this.onStateChange();

      if (!isComplete) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }

  animateSnapTo(onStart) {
    const animate = () => {
      const isComplete = this.renderer.updateSnapToAnimation();
      this.onStateChange();

      if (!isComplete) {
        requestAnimationFrame(animate);
      }
    };
    
    if (onStart) {
      onStart();
    }
    
    requestAnimationFrame(animate);
  }

  findBestDropTarget() {
    if (!this.renderer.draggedCards) return null;
    
    // Get dragged card position (with offset)
    const draggedX = this.renderer.draggedCards.x + this.renderer.dragOffset.x;
    const draggedY = this.renderer.draggedCards.y + this.renderer.dragOffset.y;
    const cardWidth = this.renderer.cardWidth;
    const cardHeight = this.renderer.cardHeight;
    
    // Find all valid targets
    const validTargets = [];
    
    // Check all foundations
    for (let i = 0; i < 4; i++) {
      const target = { type: 'foundation', index: i };
      if (GameRules.canMove(this.gameState, this.dragSource, target, this.dragCardIndex)) {
        const pos = this.renderer.layout.foundations[i];
        validTargets.push({ target, pos });
      }
    }
    
    // Check all tableau piles
    for (let i = 0; i < 7; i++) {
      const target = { type: 'tableau', index: i };
      if (GameRules.canMove(this.gameState, this.dragSource, target, this.dragCardIndex)) {
        const pos = this.getTargetPosition(target);
        validTargets.push({ target, pos });
      }
    }
    
    if (validTargets.length === 0) return null;
    
    // Calculate intersection area with each valid target
    const intersections = validTargets.map(({ target, pos }) => {
      const overlapX = Math.max(0, Math.min(draggedX + cardWidth, pos.x + cardWidth) - Math.max(draggedX, pos.x));
      const overlapY = Math.max(0, Math.min(draggedY + cardHeight, pos.y + cardHeight) - Math.max(draggedY, pos.y));
      const area = overlapX * overlapY;
      
      // Calculate distance from dragged card center to target center
      const dragCenterX = draggedX + cardWidth / 2;
      const dragCenterY = draggedY + cardHeight / 2;
      const targetCenterX = pos.x + cardWidth / 2;
      const targetCenterY = pos.y + cardHeight / 2;
      const distance = Math.sqrt(
        Math.pow(dragCenterX - targetCenterX, 2) + 
        Math.pow(dragCenterY - targetCenterY, 2)
      );
      
      return { target, pos, area, distance };
    });
    
    // Filter targets with intersection
    const intersecting = intersections.filter(t => t.area > 0);
    
    if (intersecting.length === 0) return null;
    if (intersecting.length === 1) return intersecting[0].target;
    
    // Multiple intersections - choose closest by distance
    intersecting.sort((a, b) => b.area - a.area || a.distance - b.distance);
    return intersecting[0].target;
  }

  getTargetPosition(target) {
    if (target.type === 'foundation') {
      return this.renderer.layout.foundations[target.index];
    } else if (target.type === 'tableau') {
      const tableauPos = this.renderer.layout.tableau[target.index];
      const pile = this.gameState.tableau[target.index];
      
      // Calculate Y position using same logic as renderer - different spacing for face-up vs face-down
      let cumulativeY = 0;
      for (let i = 0; i < pile.length; i++) {
        const card = pile[i];
        const cardOffset = card.faceUp 
          ? Math.floor(this.renderer.cardHeight * 0.35) 
          : Math.floor(this.renderer.cardHeight * 0.21);
        cumulativeY += cardOffset;
      }
      
      return {
        x: tableauPos.x,
        y: tableauPos.y + cumulativeY
      };
    }
    return { x: 0, y: 0 };
  }

  startDrag(source, x, y, cardIndex = null) {
    this.isDragging = true;
    this.dragSource = source;
    this.dragCardIndex = cardIndex;
    this.dragStartPos = { x, y };

    let cards = [];
    let dragX = 0;
    let dragY = 0;

    if (source.type === 'waste') {
      cards = [this.gameState.waste[this.gameState.waste.length - 1]];
      const wasteLayout = this.renderer.layout.waste;
      
      // Calculate X position - waste shows up to 3 cards overlapping
      const displayCount = Math.min(3, this.gameState.waste.length);
      const wasteOverlap = Math.floor(this.renderer.cardWidth * 0.45);
      const cardPosition = displayCount - 1; // Last card position (0-indexed)
      
      dragX = wasteLayout.x + cardPosition * wasteOverlap;
      dragY = wasteLayout.y;
    } else if (source.type === 'tableau') {
      const pile = this.gameState.tableau[source.index];
      const startIndex = cardIndex !== null ? cardIndex : pile.length - 1;
      cards = pile.slice(startIndex);
      const tableauLayout = this.renderer.layout.tableau[source.index];
      dragX = tableauLayout.x;
      
      // Calculate Y position using same logic as renderer - different spacing for face-up vs face-down
      let cumulativeY = 0;
      for (let i = 0; i < startIndex; i++) {
        const card = pile[i];
        const cardOffset = card.faceUp 
          ? Math.floor(this.renderer.cardHeight * 0.35) 
          : Math.floor(this.renderer.cardHeight * 0.21);
        cumulativeY += cardOffset;
      }
      dragY = tableauLayout.y + cumulativeY;
    } else if (source.type === 'foundation') {
      const foundation = this.gameState.foundations[source.index];
      cards = [foundation[foundation.length - 1]];
      const foundationLayout = this.renderer.layout.foundations[source.index];
      dragX = foundationLayout.x;
      dragY = foundationLayout.y;
    }

    // Pass source info so renderer knows which cards to skip
    const sourceInfo = {
      type: source.type,
      index: source.index,
      cardIndex: cardIndex
    };
    this.renderer.setDraggedCards(cards, dragX, dragY, sourceInfo);
  }

  isValidDropTarget(target) {
    return target.type === 'foundation' || target.type === 'tableau';
  }

  handleTap(x, y) {
    const target = this.renderer.getClickTarget(x, y, this.gameState);
    
    if (!target) return;
    
    // Stock tap is already handled in handlePointerDown
    if (target.type === 'stock') return;
    
    // Try auto-move for tapped card
    if (target.type === 'waste' || target.type === 'tableau' || target.type === 'foundation') {
      this.tryAutoMove(target);
    }
  }

  tryAutoMove(source) {
    let card = null;
    let cardIndex = 0;
    
    // Get the card to move
    if (source.type === 'waste') {
      if (this.gameState.waste.length === 0) return;
      card = this.gameState.waste[this.gameState.waste.length - 1];
    } else if (source.type === 'tableau') {
      const pile = this.gameState.tableau[source.index];
      if (pile.length === 0) return;
      
      // Find first face-up card
      cardIndex = source.cardIndex;
      for (let i = cardIndex; i >= 0; i--) {
        if (pile[i].faceUp) {
          cardIndex = i;
          break;
        }
      }
      card = pile[cardIndex];
      if (!card.faceUp) return;
    } else if (source.type === 'foundation') {
      const foundation = this.gameState.foundations[source.index];
      if (foundation.length === 0) return;
      card = foundation[foundation.length - 1];
    }
    
    if (!card) return;
    
    // Check tap move mode from config
    const tapMoveMode = this.gameState.config.tapMoveMode || 'allValidMoves';
    
    // 1. Try to move to foundation (always allowed)
    for (let i = 0; i < 4; i++) {
      const foundationTarget = { type: 'foundation', index: i };
      if (GameRules.canMove(this.gameState, source, foundationTarget, cardIndex)) {
        this.executeAutoMove(source, foundationTarget, cardIndex);
        return;
      }
    }
    
    // 2. Try to move to empty tableau (only for Kings, always allowed)
    if (card.rank === 'K') {
      for (let i = 0; i < 7; i++) {
        if (this.gameState.tableau[i].length === 0) {
          const tableauTarget = { type: 'tableau', index: i };
          if (GameRules.canMove(this.gameState, source, tableauTarget, cardIndex)) {
            this.executeAutoMove(source, tableauTarget, cardIndex);
            return;
          }
        }
      }
    }
    
    // 3. Try to move to non-empty tableau (only if mode allows all valid moves)
    if (tapMoveMode === 'allValidMoves') {
      for (let i = 0; i < 7; i++) {
        if (this.gameState.tableau[i].length > 0) {
          const tableauTarget = { type: 'tableau', index: i };
          if (GameRules.canMove(this.gameState, source, tableauTarget, cardIndex)) {
            this.executeAutoMove(source, tableauTarget, cardIndex);
            return;
          }
        }
      }
    }
    
    // No valid move found - play shake animation
    this.playShakeAnimation(source, cardIndex);
  }

  executeAutoMove(source, target, cardIndex) {
    // Get cards to move
    let cards = [];
    let startX = 0, startY = 0;
    
    if (source.type === 'waste') {
      cards = [this.gameState.waste[this.gameState.waste.length - 1]];
      const wasteLayout = this.renderer.layout.waste;
      const displayCount = Math.min(3, this.gameState.waste.length);
      const wasteOverlap = Math.floor(this.renderer.cardWidth * 0.45);
      startX = wasteLayout.x + (displayCount - 1) * wasteOverlap;
      startY = wasteLayout.y;
    } else if (source.type === 'tableau') {
      const pile = this.gameState.tableau[source.index];
      cards = pile.slice(cardIndex);
      const tableauLayout = this.renderer.layout.tableau[source.index];
      startX = tableauLayout.x;
      let cumulativeY = 0;
      for (let i = 0; i < cardIndex; i++) {
        const card = pile[i];
        const cardOffset = card.faceUp 
          ? Math.floor(this.renderer.cardHeight * 0.35) 
          : Math.floor(this.renderer.cardHeight * 0.21);
        cumulativeY += cardOffset;
      }
      startY = tableauLayout.y + cumulativeY;
    } else if (source.type === 'foundation') {
      const foundation = this.gameState.foundations[source.index];
      cards = [foundation[foundation.length - 1]];
      const foundationLayout = this.renderer.layout.foundations[source.index];
      startX = foundationLayout.x;
      startY = foundationLayout.y;
    }
    
    // Set dragged cards for animation
    const sourceInfo = {
      type: source.type,
      index: source.index,
      cardIndex: cardIndex
    };
    this.renderer.setDraggedCards(cards, startX, startY, sourceInfo);
    
    // Get target position
    const targetPos = this.getTargetPosition(target);
    
    // Animate to target
    this.renderer.startSnapToAnimation(targetPos, () => {
      const revealedCard = GameRules.executeMove(this.gameState, source, target, cardIndex);
      
      this.renderer.clearDraggedCards();
      
      // Start flip animation if a card was revealed
      if (revealedCard && source.type === 'tableau') {
        this.renderer.startRevealFlipAnimation(revealedCard, source.index, this.gameState);
      }
      
      this.onStateChange();
      
      if (this.gameState.canAutoCollect()) {
        setTimeout(() => {
          this.gameState.autoCollect();
          this.onStateChange();
        }, 300);
      }
      
      this.gameState.checkWin();
    });
    
    // Start the animation loop!
    this.animateSnapTo();
  }

  playShakeAnimation(source, cardIndex) {
    let cards = [];
    let cardX = 0, cardY = 0;
    
    if (source.type === 'waste') {
      const wasteLayout = this.renderer.layout.waste;
      const displayCount = Math.min(3, this.gameState.waste.length);
      const wasteOverlap = Math.floor(this.renderer.cardWidth * 0.45);
      cardX = wasteLayout.x + (displayCount - 1) * wasteOverlap;
      cardY = wasteLayout.y;
      cards = [this.gameState.waste[this.gameState.waste.length - 1]];
    } else if (source.type === 'tableau') {
      const pile = this.gameState.tableau[source.index];
      const tableauLayout = this.renderer.layout.tableau[source.index];
      cardX = tableauLayout.x;
      let cumulativeY = 0;
      for (let i = 0; i < cardIndex; i++) {
        const c = pile[i];
        const cardOffset = c.faceUp 
          ? Math.floor(this.renderer.cardHeight * 0.35) 
          : Math.floor(this.renderer.cardHeight * 0.21);
        cumulativeY += cardOffset;
      }
      cardY = tableauLayout.y + cumulativeY;
      // Get all cards from cardIndex to end (shake the whole stack)
      cards = pile.slice(cardIndex);
    } else if (source.type === 'foundation') {
      const foundationLayout = this.renderer.layout.foundations[source.index];
      cardX = foundationLayout.x;
      cardY = foundationLayout.y;
      cards = [this.gameState.foundations[source.index][this.gameState.foundations[source.index].length - 1]];
    }
    
    if (cards.length === 0) return;
    
    // Start shake animation with all cards
    this.renderer.startShakeAnimation(cardX, cardY, cards, source);
  }

  cancelDrag() {
    this.isDragging = false;
    this.dragSource = null;
    this.dragCardIndex = null;
    this.renderer.clearDraggedCards();
  }
}

export default InputHandler;
