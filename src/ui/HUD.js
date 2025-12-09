import ColorUtils from '../utils/ColorUtils.js';
import Constants from '../config/Constants.js';

/**
 * HUD (Heads-Up Display)
 * Manages all UI elements including timer, score, buttons
 */
class HUD {
  constructor(config, onCTAClick, onUndoClick, onHintClick) {
    this.config = config;
    this.onCTAClick = onCTAClick;
    this.onUndoClick = onUndoClick;
    this.onHintClick = onHintClick;

    this.timerSeconds = config.timerSeconds || 0;
    this.remainingSeconds = this.timerSeconds;
    this.timerInterval = null;
    this.isPaused = false;

    this.elements = {};
    this.createHUD();
  }

  createHUD() {
    const isMobile = Constants.isMobile();
    const hudConfig = this.config.visual.hud;
    const fontSize = isMobile ? hudConfig.fontSize.mobile : hudConfig.fontSize.desktop;

    // Modern pill-shaped HUD elements (mobile game style)

    // Timer pill (top-left)
    if (this.timerSeconds > 0) {
      const canvas = document.getElementById('game-canvas');
      const canvasWidth = canvas ? canvas.clientWidth : window.innerWidth;
      const topMargin = Math.floor(canvasWidth * 0.025);
      const leftMargin = Math.floor(canvasWidth * 0.025);
      const pillPadding = Math.floor(canvasWidth * 0.012);
      
      const timerPill = document.createElement('div');
      timerPill.id = 'timer-pill';
      timerPill.style.cssText = `
        position: absolute;
        top: ${topMargin}px;
        left: ${leftMargin}px;
        padding: ${pillPadding}px ${pillPadding * 1.8}px;
        background: ${hudConfig.pillBackground};
        border-radius: ${pillPadding * 2.4}px;
        box-shadow: 0 ${Math.floor(canvasWidth * 0.005)}px ${Math.floor(canvasWidth * 0.015)}px rgba(0, 0, 0, 0.25);
        backdrop-filter: blur(10px);
        display: flex;
        align-items: center;
        gap: ${Math.floor(canvasWidth * 0.01)}px;
        z-index: 100;
      `;

      const timerText = document.createElement('span');
      timerText.id = 'timer';
      timerText.textContent = '5:00';
      timerText.style.cssText = `
        font-family: Arial, sans-serif;
        font-weight: bold;
        font-size: ${fontSize};
        color: white;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
      `;

      timerPill.appendChild(timerText);
      document.body.appendChild(timerPill);
      this.elements.timer = timerText;
      this.elements.timerPill = timerPill;
    }

    // Moves/Stock counter pill (top-right)
    const canvas = document.getElementById('game-canvas');
    const canvasWidth = canvas ? canvas.clientWidth : window.innerWidth;
    const topMargin = Math.floor(canvasWidth * 0.025);
    const rightMargin = Math.floor(canvasWidth * 0.025);
    const pillPadding = Math.floor(canvasWidth * 0.012);
    
    const statsPill = document.createElement('div');
    statsPill.id = 'stats-pill';
    statsPill.style.cssText = `
      position: absolute;
      top: ${topMargin}px;
      right: ${rightMargin}px;
      padding: ${pillPadding}px ${pillPadding * 1.8}px;
      background: linear-gradient(135deg, rgba(45, 134, 89, 0.85) 0%, rgba(30, 90, 58, 0.85) 100%);
      border-radius: ${pillPadding * 2.4}px;
      box-shadow: 0 ${Math.floor(canvasWidth * 0.005)}px ${Math.floor(canvasWidth * 0.015)}px rgba(0, 0, 0, 0.25);
      backdrop-filter: blur(10px);
      display: flex;
      align-items: center;
      gap: ${Math.floor(canvasWidth * 0.015)}px;
      z-index: 100;
    `;

    if (this.config.showMoveCounter) {
      const movesText = document.createElement('span');
      movesText.id = 'moves';
      movesText.textContent = '0';
      movesText.style.cssText = `
        font-family: Arial, sans-serif;
        font-weight: bold;
        font-size: ${fontSize};
        color: white;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
      `;

      const movesLabel = document.createElement('span');
      movesLabel.textContent = 'moves';
      movesLabel.style.cssText = `
        font-family: Arial, sans-serif;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.8);
        text-transform: uppercase;
      `;

      statsPill.appendChild(movesText);
      statsPill.appendChild(movesLabel);
      this.elements.moves = movesText;
    }

    document.body.appendChild(statsPill);
    this.elements.statsPill = statsPill;

    // Bottom controls container (chunky mobile game style)
    const bottomControls = document.createElement('div');
    bottomControls.id = 'bottom-controls';
    bottomControls.style.cssText = `
      position: absolute;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 20px;
      align-items: center;
      z-index: 100;
    `;

    // Pause button (chunky circular)
    const pauseButton = this.createBottomButton('Pause', hudConfig.circularButtonBackground, '❚❚');
    pauseButton.addEventListener('click', () => this.onPauseClick());
    bottomControls.appendChild(pauseButton);
    this.elements.pauseButton = pauseButton;

    // Finish/CTA button (large pill-shaped, bright green)
    const ctaButton = document.createElement('button');
    ctaButton.id = 'cta-button';
    ctaButton.textContent = 'New Game';
    const ctaPadding = isMobile ? hudConfig.ctaButtonPadding.mobile : hudConfig.ctaButtonPadding.desktop;
    const ctaFontSize = isMobile ? hudConfig.ctaButtonFontSize.mobile : hudConfig.ctaButtonFontSize.desktop;

    ctaButton.style.cssText = `
      padding: ${ctaPadding};
      font-size: ${ctaFontSize};
      font-weight: bold;
      background: ${hudConfig.ctaButtonBackground};
      color: white;
      border: none;
      border-radius: 50px;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3), inset 0 -3px 0 rgba(0, 0, 0, 0.2);
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
      transition: transform 0.15s, box-shadow 0.15s;
      font-family: Arial, sans-serif;
      letter-spacing: 0.5px;
    `;
    ctaButton.addEventListener('mousedown', () => {
      ctaButton.style.transform = 'translateY(2px)';
      ctaButton.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3), inset 0 -2px 0 rgba(0, 0, 0, 0.2)';
    });
    ctaButton.addEventListener('mouseup', () => {
      ctaButton.style.transform = 'translateY(0)';
      ctaButton.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.3), inset 0 -3px 0 rgba(0, 0, 0, 0.2)';
    });
    ctaButton.addEventListener('mouseleave', () => {
      ctaButton.style.transform = 'translateY(0)';
      ctaButton.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.3), inset 0 -3px 0 rgba(0, 0, 0, 0.2)';
    });
    ctaButton.addEventListener('click', () => this.onCTAClick());
    bottomControls.appendChild(ctaButton);
    this.elements.ctaButton = ctaButton;

    // Undo button (chunky circular)
    const undoButton = this.createBottomButton('Undo', hudConfig.circularButtonBackground, '↶');
    undoButton.addEventListener('click', () => this.onUndoClick());
    bottomControls.appendChild(undoButton);
    this.elements.undoButton = undoButton;

    document.body.appendChild(bottomControls);
    this.elements.bottomControls = bottomControls;
  }

  createBottomButton(text, color, icon) {
    const isMobile = Constants.isMobile();
    const hudConfig = this.config.visual.hud;
    const buttonSize = isMobile ? hudConfig.buttonSize.mobile : hudConfig.buttonSize.desktop;

    const button = document.createElement('button');
    const darkerColor = ColorUtils.adjustColor(color, hudConfig.circularButtonColorDarken);

    button.style.cssText = `
      width: ${buttonSize}px;
      height: ${buttonSize}px;
      background: linear-gradient(180deg, ${color} 0%, ${darkerColor} 100%);
      border: none;
      border-radius: 50%;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), inset 0 -3px 0 rgba(0, 0, 0, 0.15);
      transition: transform 0.15s, box-shadow 0.15s;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: white;
      font-family: Arial, sans-serif;
      position: relative;
    `;

    const iconDiv = document.createElement('div');
    iconDiv.textContent = icon;
    iconDiv.style.cssText = `
      font-size: 28px;
      line-height: 1;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
    `;

    const textDiv = document.createElement('div');
    textDiv.textContent = text;
    textDiv.style.cssText = `
      font-size: 11px;
      font-weight: bold;
      text-transform: capitalize;
      margin-top: 4px;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
    `;

    button.appendChild(iconDiv);
    button.appendChild(textDiv);

    button.addEventListener('mousedown', () => {
      button.style.transform = 'translateY(2px) scale(0.95)';
      button.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.3), inset 0 -2px 0 rgba(0, 0, 0, 0.15)';
    });
    button.addEventListener('mouseup', () => {
      button.style.transform = 'translateY(0) scale(1)';
      button.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3), inset 0 -3px 0 rgba(0, 0, 0, 0.15)';
    });
    button.addEventListener('mouseleave', () => {
      button.style.transform = 'translateY(0) scale(1)';
      button.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3), inset 0 -3px 0 rgba(0, 0, 0, 0.15)';
    });

    return button;
  }

  onPauseClick() {
    if (this.isPaused) {
      this.resumeTimer();
      this.isPaused = false;
    } else {
      this.pauseTimer();
      this.isPaused = true;
    }
  }

  createButton(text, onClick) {
    const button = document.createElement('button');
    button.textContent = text;
    button.style.cssText = `
      padding: 8px 16px;
      background: rgba(255, 255, 255, 0.2);
      color: white;
      border: 1px solid rgba(255, 255, 255, 0.3);
      border-radius: 5px;
      cursor: pointer;
      font-size: 14px;
      transition: background 0.2s;
    `;
    button.addEventListener('mouseover', () => {
      button.style.background = 'rgba(255, 255, 255, 0.3)';
    });
    button.addEventListener('mouseout', () => {
      button.style.background = 'rgba(255, 255, 255, 0.2)';
    });
    button.addEventListener('click', onClick);
    return button;
  }

  startTimer() {
    if (this.timerSeconds === 0) return;

    this.timerInterval = setInterval(() => {
      if (!this.isPaused) {
        this.remainingSeconds--;
        this.updateTimer();

        if (this.remainingSeconds <= 0) {
          this.stopTimer();
          this.onTimerExpired();
        }
      }
    }, 1000);

    this.updateTimer();
  }

  updateTimer() {
    if (!this.elements.timer) return;

    const minutes = Math.floor(this.remainingSeconds / 60);
    const seconds = this.remainingSeconds % 60;
    this.elements.timer.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  pauseTimer() {
    this.isPaused = true;
  }

  resumeTimer() {
    this.isPaused = false;
  }

  updateMoves(moves) {
    if (this.elements.moves) {
      this.elements.moves.textContent = moves;
    }
  }

  updateScore(score) {
    if (this.elements.score) {
      this.elements.score.textContent = score;
    }
  }

  showWinScreen(score, moves, time) {
    const winScreen = document.createElement('div');
    winScreen.id = 'win-screen';
    winScreen.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 200;
      color: white;
      font-family: Arial, sans-serif;
    `;

    winScreen.innerHTML = `
      <h1 style="font-size: 48px; margin: 0 0 20px 0;">You Win!</h1>
      <p style="font-size: 24px; margin: 10px;">Score: ${score}</p>
      ${moves ? `<p style="font-size: 24px; margin: 10px;">Moves: ${moves}</p>` : ''}
      ${time ? `<p style="font-size: 24px; margin: 10px;">Time: ${time}</p>` : ''}
    `;

    document.body.appendChild(winScreen);

    // Update CTA button text to "Install Now"
    setTimeout(() => {
      if (this.elements.ctaButton) {
        this.elements.ctaButton.textContent = 'Install Now';
      }
    }, 1000);
  }

  showTimeoutScreen(score, moves) {
    const timeoutScreen = document.createElement('div');
    timeoutScreen.id = 'timeout-screen';
    timeoutScreen.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 200;
      color: white;
      font-family: Arial, sans-serif;
    `;

    timeoutScreen.innerHTML = `
      <h1 style="font-size: 48px; margin: 0 0 20px 0;">Time's Up!</h1>
      <p style="font-size: 24px; margin: 10px;">Score: ${score}</p>
      ${moves ? `<p style="font-size: 24px; margin: 10px;">Moves: ${moves}</p>` : ''}
      <p style="font-size: 18px; margin: 20px; max-width: 400px; text-align: center;">
        Want to continue playing? Download the full game!
      </p>
    `;

    document.body.appendChild(timeoutScreen);

    // Update CTA button text to "Install Now"
    setTimeout(() => {
      if (this.elements.ctaButton) {
        this.elements.ctaButton.textContent = 'Install Now';
      }
    }, 1000);
  }

  onTimerExpired() {
    console.log('Timer expired');
  }
}

export default HUD;
