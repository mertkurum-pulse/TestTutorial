/**
 * AssetLoader
 * Utility for loading game assets
 */

class AssetLoader {
  /**
   * Load all game assets from config
   * @param {Object} assetConfig - Asset configuration object
   * @returns {Promise<Object>} Object containing all loaded assets
   */
  static async loadAll(assetConfig) {
    const assets = {};
    const assetPaths = AssetLoader.buildAssetPathMap(assetConfig);

    console.log(`Loading ${Object.keys(assetPaths).length} assets...`);

    const promises = Object.entries(assetPaths).map(([key, path]) => {
      return AssetLoader.loadImage(path)
        .then(img => {
          assets[key] = img;
          console.log(`✓ Loaded: ${key}`);
        })
        .catch(error => {
          throw new Error(`Failed to load required asset "${key}" from ${path}: ${error.message}`);
        });
    });

    await Promise.all(promises);

    console.log(`✓ All ${Object.keys(assets).length} assets loaded successfully`);
    return assets;
  }

  /**
   * Build a flat map of asset keys to paths
   * @param {Object} assetConfig - Asset configuration object
   * @returns {Object} Flat map of asset keys to paths
   */
  static buildAssetPathMap(assetConfig) {
    const pathMap = {};

    // Background assets
    pathMap.background = assetConfig.backgrounds.gameplay;
    pathMap.radialGradient = assetConfig.backgrounds.radialGradient;

    // Card assets
    pathMap.cardBack = assetConfig.cards.back;
    pathMap.cardFront = assetConfig.cards.front;
    pathMap.shadow = assetConfig.cards.shadow;
    pathMap.container = assetConfig.cards.container;
    pathMap.slotFrame = assetConfig.cards.slotFrame;
    pathMap.iconRefresh = assetConfig.cards.iconRefresh;
    pathMap.divider = assetConfig.cards.divider;

    // Suit assets
    pathMap.suitH = assetConfig.cards.suits.H;
    pathMap.suitD = assetConfig.cards.suits.D;
    pathMap.suitC = assetConfig.cards.suits.C;
    pathMap.suitS = assetConfig.cards.suits.S;

    // Rank assets - Red
    for (let i = 1; i <= 13; i++) {
      pathMap[`rankRed${i}`] = assetConfig.cards.ranks.red[i];
    }

    // Rank assets - Black
    for (let i = 1; i <= 13; i++) {
      pathMap[`rankBlack${i}`] = assetConfig.cards.ranks.black[i];
    }

    // Rank assets - White
    if (assetConfig.cards.ranks.white) {
      pathMap.rankWhite1 = assetConfig.cards.ranks.white[1];
    }

    // UI assets
    pathMap.buttonUndo = assetConfig.ui.buttonUndo;

    return pathMap;
  }

  /**
   * Load a single image
   * @param {string} path - Path to image file
   * @returns {Promise<HTMLImageElement>} Loaded image element
   */
  static loadImage(path) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        resolve(img);
      };

      img.onerror = () => {
        reject(new Error(`Image failed to load`));
      };

      img.src = path;
    });
  }

  /**
   * Preload images for faster initial loading
   * This can be called before the game starts to improve perceived performance
   * @param {Array<string>} paths - Array of image paths to preload
   * @returns {Promise<void>}
   */
  static async preload(paths) {
    const promises = paths.map(path => AssetLoader.loadImage(path));
    await Promise.all(promises);
  }

  /**
   * Get image dimensions without loading the full image
   * @param {string} path - Path to image file
   * @returns {Promise<Object>} Object with width and height
   */
  static async getImageDimensions(path) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.src = path;
    });
  }
}

export default AssetLoader;
