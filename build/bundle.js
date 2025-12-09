import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { minify as terserMinify } from 'terser';
import { minify as htmlMinify } from 'html-minifier';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

async function readFile(filePath) {
  return fs.promises.readFile(filePath, 'utf8');
}

function imageToBase64(filePath) {
  const imageBuffer = fs.readFileSync(filePath);
  const base64Image = imageBuffer.toString('base64');
  const ext = path.extname(filePath).toLowerCase();
  const mimeType = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml'
  }[ext] || 'image/png';

  return `data:${mimeType};base64,${base64Image}`;
}

async function bundleJavaScript() {
  const jsFiles = [
    // Config and Constants (must be first for dependencies)
    'src/config/Constants.js',
    'src/utils/ColorUtils.js',
    'src/utils/LayoutCalculator.js',
    // Core game files
    'src/core/Card.js',
    'src/core/LevelParser.js',
    'src/core/GameState.js',
    'src/core/GameRules.js',
    'src/core/Renderer.js',
    'src/core/InputHandler.js',
    // Network adapters
    'src/networks/AdNetworkInterface.js',
    'src/networks/AppLovinAdapter.js',
    // UI
    'src/ui/HUD.js'
  ];

  let bundledCode = '';

  for (const file of jsFiles) {
    const filePath = path.join(rootDir, file);
    let code = await readFile(filePath);

    // Remove ES6 imports and exports
    code = code.replace(/export default (\w+);?/g, '');
    code = code.replace(/import .* from .*;?\n?/g, '');

    bundledCode += code + '\n\n';
  }

  return bundledCode;
}

async function createBundledHTML() {
  console.log('Starting build process...\n');

  const indexHtml = await readFile(path.join(rootDir, 'index.html'));

  // Load all config files
  const gameConfig = JSON.parse(await readFile(path.join(rootDir, 'config/game-config.json')));
  const visualConfig = JSON.parse(await readFile(path.join(rootDir, 'config/visual-config.json')));
  const assetConfig = JSON.parse(await readFile(path.join(rootDir, 'config/asset-config.json')));
  const networkConfig = JSON.parse(await readFile(path.join(rootDir, 'config/network-config.json')));

  // Merge all configs
  const config = {
    ...gameConfig,
    visual: visualConfig,
    assets: assetConfig,
    network: networkConfig
  };

  console.log('📦 Bundling JavaScript files...');
  const bundledJS = await bundleJavaScript();

  console.log('🗜️  Minifying JavaScript...');
  const minifiedJS = await terserMinify(bundledJS, {
    compress: {
      dead_code: true,
      drop_console: false,
      drop_debugger: true,
      keep_classnames: true,
      keep_fnames: false
    },
    mangle: {
      keep_classnames: true
    },
    format: {
      comments: false
    }
  });

  console.log('🖼️  Converting images to base64...');
  
  // Function to get asset key from filename
  function getAssetKey(filename) {
    if (/Card_Red_(\d+)/.test(filename)) {
      const match = filename.match(/Card_Red_(\d+)/);
      return 'rankRed' + match[1];
    } else if (/Card_Black_(\d+)/.test(filename)) {
      const match = filename.match(/Card_Black_(\d+)/);
      return 'rankBlack' + match[1];
    } else if (/Card_White_(\d+)/.test(filename)) {
      const match = filename.match(/Card_White_(\d+)/);
      return 'rankWhite' + match[1];
    } else if (/Background_Gameplay_Default/.test(filename)) {
      return 'background';
    } else if (/RadialGradient_02/.test(filename)) {
      return 'radialGradient';
    } else if (/Card_Back\.png$/.test(filename)) {
      return 'cardBack';
    } else if (/Card_Front\.png$/.test(filename)) {
      return 'cardFront';
    } else if (/Card_Shadow/.test(filename)) {
      return 'shadow';
    } else if (/Container_CardHolder/.test(filename)) {
      return 'container';
    } else if (/SlotFrame/.test(filename)) {
      return 'slotFrame';
    } else if (/Icon_Refresh/.test(filename)) {
      return 'iconRefresh';
    } else if (/Divider_Popup_Green/.test(filename)) {
      return 'divider';
    } else if (/Suit_Heart/.test(filename)) {
      return 'suitH';
    } else if (/Suit_Diamond/.test(filename)) {
      return 'suitD';
    } else if (/Suit_Club/.test(filename)) {
      return 'suitC';
    } else if (/Suit_Spade/.test(filename)) {
      return 'suitS';
    } else if (/Button_Undo/.test(filename)) {
      return 'buttonUndo';
    }
    return null;
  }
  
  // Auto-scan and load all PNG files from asset directories with proper keys
  const assetMap = {};
  
  // Scan backgrounds folder
  const backgroundsDir = path.join(rootDir, 'assets/backgrounds');
  const backgroundFiles = fs.readdirSync(backgroundsDir).filter(f => f.endsWith('.png'));
  for (const file of backgroundFiles) {
    const filePath = path.join(backgroundsDir, file);
    const assetKey = getAssetKey(file);
    if (assetKey) {
      assetMap[assetKey] = imageToBase64(filePath);
    }
  }
  
  // Scan cards folder
  const cardsDir = path.join(rootDir, 'assets/cards');
  const cardFiles = fs.readdirSync(cardsDir).filter(f => f.endsWith('.png'));
  for (const file of cardFiles) {
    const filePath = path.join(cardsDir, file);
    const assetKey = getAssetKey(file);
    if (assetKey) {
      assetMap[assetKey] = imageToBase64(filePath);
    }
  }
  
  console.log(`   Loaded ${Object.keys(assetMap).length} images with proper asset keys`);

  console.log('🔧 Building final HTML...');

  let finalHTML = indexHtml;

  const scriptContent = `
${minifiedJS.code}

(async function() {
  const CONFIG = ${JSON.stringify(config)};
  const ASSET_MAP = ${JSON.stringify(assetMap)};

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.config = CONFIG;
      this.gameState = null;
      this.renderer = null;
      this.inputHandler = null;
      this.hud = null;
      this.adNetwork = null;
      this.assets = {};
      this.animationFrameId = null;
      this.userInteractionCount = 0;
      this.hasPlayedGame = false;
    }

    async init() {
      try {
        await this.loadAssets();
        this.setupCanvas();
        this.initializeAdNetwork();
        this.initializeGame();
        this.hideLoadingScreen();
        this.startGameLoop();
      } catch (error) {
        console.error('Failed to initialize game:', error);
      }
    }

    async loadAssets() {
      const promises = Object.entries(ASSET_MAP).map(([assetKey, dataUrl]) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            this.assets[assetKey] = img;
            resolve();
          };
          img.onerror = () => {
            resolve();
          };
          img.src = dataUrl;
        });
      });

      await Promise.all(promises);
    }

    setupCanvas() {
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;

      this.canvas.style.width = width + 'px';
      this.canvas.style.height = height + 'px';

      this.canvas.width = width * dpr;
      this.canvas.height = height * dpr;

      this.ctx.scale(dpr, dpr);
    }

    initializeAdNetwork() {
      const networkType = this.config.network.network || 'test';

      if (networkType === 'applovin') {
        this.adNetwork = new AppLovinAdapter();
        this.adNetwork.initialize();
      }
    }

    initializeGame() {
      this.gameState = new GameState(this.config);
      this.renderer = new Renderer(this.canvas, this.assets, this.config);
      this.renderer.getTableauPileFromRenderer = (index) => this.gameState.tableau[index];

      this.inputHandler = new InputHandler(
        this.canvas,
        this.gameState,
        this.renderer,
        () => this.onStateChange()
      );

      this.hud = new HUD(
        this.config,
        () => this.onCTAClick(),
        () => this.onUndoClick(),
        () => this.onHintClick()
      );

      this.hud.startTimer();
      this.hud.onTimerExpired = () => this.onTimerExpired();
    }

    onStateChange() {
      this.userInteractionCount++;
      this.hasPlayedGame = true;

      this.hud.updateMoves(this.gameState.moveCount);
      this.hud.updateScore(this.gameState.score);

      if (this.gameState.gameWon) {
        this.onGameWon();
      }

      this.render();
    }

    onGameWon() {
      this.hud.stopTimer();
      const timeStr = this.hud.elements.timer ? this.hud.elements.timer.textContent : null;
      this.hud.showWinScreen(this.gameState.score, this.gameState.moveCount, timeStr);

      if (this.adNetwork) {
        this.adNetwork.trackEvent('game_won', {
          score: this.gameState.score,
          moves: this.gameState.moveCount
        });
      }
    }

    onTimerExpired() {
      this.gameState.gameOver = true;
      this.hud.showTimeoutScreen(this.gameState.score, this.gameState.moveCount);

      if (this.adNetwork) {
        this.adNetwork.trackEvent('game_timeout', {
          score: this.gameState.score,
          moves: this.gameState.moveCount
        });
      }
    }

    onCTAClick() {
      const minInteractions = this.config.network.minInteractions || 3;
      if (!this.hasPlayedGame || this.userInteractionCount < minInteractions) {
        console.log('User must interact with the game before installing');

        if (this.hud && this.hud.elements.ctaButton) {
          const btn = this.hud.elements.ctaButton;
          const originalText = btn.textContent;
          btn.textContent = 'Play First!';
          btn.style.animation = 'shake 0.5s';

          setTimeout(() => {
            btn.textContent = originalText;
            btn.style.animation = '';
          }, 1000);
        }

        if (this.adNetwork) {
          this.adNetwork.trackEvent('cta_blocked_no_interaction');
        }
        return;
      }

      if (this.adNetwork) {
        this.adNetwork.openStore();
        this.adNetwork.trackEvent('cta_clicked', {
          interactions: this.userInteractionCount,
          moves: this.gameState.moveCount
        });
      }
    }

    onUndoClick() {
      if (this.gameState.undo()) {
        this.onStateChange();
      }
    }

    onHintClick() {
      const hint = GameRules.getHint(this.gameState);
      if (hint) {
        console.log('Hint:', hint);
      }
    }

    startGameLoop() {
      const loop = () => {
        this.render();
        this.animationFrameId = requestAnimationFrame(loop);
      };
      loop();
    }

    render() {
      this.renderer.render(this.gameState);
    }

    hideLoadingScreen() {
      const loadingScreen = document.getElementById('loading-screen');
      if (loadingScreen) {
        loadingScreen.style.display = 'none';
      }
    }
  }

  const game = new Game();
  game.init();
})();
  `;

  const scriptRegex = /<script type="module">[\s\S]*?<\/script>/;
  finalHTML = finalHTML.replace(scriptRegex, `<script>${scriptContent}</script>`);

  console.log('🗜️  Minifying HTML...');
  finalHTML = htmlMinify(finalHTML, {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeScriptTypeAttributes: true,
    removeStyleLinkTypeAttributes: true,
    useShortDoctype: true,
    minifyCSS: true,
    minifyJS: true
  });

  const distDir = path.join(rootDir, 'dist');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  const outputPath = path.join(distDir, 'index.html');
  await fs.promises.writeFile(outputPath, finalHTML, 'utf8');

  const stats = fs.statSync(outputPath);
  const sizeInMB = (stats.size / 1024 / 1024).toFixed(2);

  console.log('\n✅ Build completed successfully!\n');
  console.log('📊 Build Statistics:');
  console.log(`   Output: ${outputPath}`);
  console.log(`   Size: ${sizeInMB} MB`);
  console.log(`   Target: <2 MB for AppLovin\n`);

  if (parseFloat(sizeInMB) > 2) {
    console.log('⚠️  WARNING: Bundle size exceeds 2 MB target!');
  }
}

createBundledHTML().catch(console.error);
