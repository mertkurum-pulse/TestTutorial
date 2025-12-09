/**
 * ConfigLoader
 * Loads and merges all configuration files
 */

class ConfigLoader {
  /**
   * Load all configuration files
   * @returns {Promise<Object>} Merged configuration object
   */
  static async loadAll() {
    try {
      const [gameConfig, visualConfig, assetConfig, networkConfig] = await Promise.all([
        ConfigLoader.loadJSON('./config/game-config.json'),
        ConfigLoader.loadJSON('./config/visual-config.json'),
        ConfigLoader.loadJSON('./config/asset-config.json'),
        ConfigLoader.loadJSON('./config/network-config.json')
      ]);

      const mergedConfig = {
        ...gameConfig,
        visual: visualConfig,
        assets: assetConfig,
        network: networkConfig
      };

      ConfigLoader.validate(mergedConfig);

      return mergedConfig;
    } catch (error) {
      console.error('Failed to load configuration:', error);
      throw new Error(`Configuration loading failed: ${error.message}`);
    }
  }

  /**
   * Load a single JSON file
   * @param {string} path - Path to JSON file
   * @returns {Promise<Object>} Parsed JSON object
   */
  static async loadJSON(path) {
    try {
      const response = await fetch(path);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      throw new Error(`Failed to load ${path}: ${error.message}`);
    }
  }

  /**
   * Validate configuration
   * @param {Object} config - Configuration object to validate
   * @throws {Error} If configuration is invalid
   */
  static validate(config) {
    // Validate game config
    if (!config.levelSeed) {
      throw new Error('Missing required field: levelSeed');
    }

    if (typeof config.timerSeconds !== 'number' || config.timerSeconds < 0) {
      throw new Error('Invalid timerSeconds: must be a non-negative number');
    }

    if (typeof config.drawCount !== 'number' || (config.drawCount !== 1 && config.drawCount !== 3)) {
      throw new Error('Invalid drawCount: must be 1 or 3');
    }

    // Validate visual config exists
    if (!config.visual || !config.visual.theme) {
      throw new Error('Missing visual configuration');
    }

    // Validate asset config exists
    if (!config.assets || !config.assets.cards) {
      throw new Error('Missing asset configuration');
    }

    // Validate network config exists
    if (!config.network || !config.network.network) {
      throw new Error('Missing network configuration');
    }

    console.log('✓ Configuration validated successfully');
  }

  /**
   * Get default configuration (fallback)
   * @returns {Object} Default configuration object
   */
  static getDefaults() {
    return {
      timerSeconds: 300,
      drawCount: 3,
      showUndo: false,
      showHint: false,
      tapMoveMode: 'foundationOnly',
      autoCollectAnimationMs: 100,
      pauseOnDrag: false,
      visual: {
        theme: {
          background: {
            color: '#2d8659',
            gradientStart: '#35925F',
            gradientEnd: '#2A7A4E'
          },
          cards: {
            borderRadius: 0.08,
            aspectRatio: 1.4,
            spacing: 0.01,
            stackOffsetRatio: 0.31,
            faceUpOffsetRatio: 0.35,
            faceDownOffsetRatio: 0.21
          }
        },
        layout: {
          margin: 16,
          hudHeight: 60,
          topPadding: 20
        },
        animations: {
          snapDuration: 250,
          shakeDuration: 200,
          shakeAmplitude: 8
        }
      },
      network: {
        network: 'test',
        minInteractions: 3
      }
    };
  }
}

export default ConfigLoader;
