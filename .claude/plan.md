# Klondike Solitaire - Architecture Refactoring Plan

## Overview
Comprehensive refactoring to improve code quality, maintainability, and architecture as a professional playable ad developer.

## Phase 1: Config Architecture

### 1.1 Create Config Structure
Create separate config files with clear responsibilities:

**`config/game-config.json`** - Game mechanics only
```json
{
  "levelSeed": "...",
  "timerSeconds": 300,
  "drawCount": 3,
  "showUndo": false,
  "showHint": false,
  "tapMoveMode": "foundationOnly",
  "autoCollectAnimationMs": 100,
  "pauseOnDrag": false
}
```

**`config/visual-config.json`** - NEW - Visual/UI settings
```json
{
  "theme": {
    "background": {
      "color": "#2d8659",
      "gradientStart": "#35925F",
      "gradientEnd": "#2A7A4E"
    },
    "cards": {
      "borderRadius": 0.08,
      "aspectRatio": 1.4,
      "spacing": 0.01,
      "stackOffsetRatio": 0.31,
      "faceUpOffsetRatio": 0.35,
      "faceDownOffsetRatio": 0.21
    },
    "colors": {
      "redSuit": "#E63946",
      "blackSuit": "#1d1d1d",
      "cardFront": "#FAFAFA",
      "cardBack": "#5BA3E8",
      "emptySlot": "rgba(0, 0, 0, 0.15)"
    }
  },
  "layout": {
    "margin": 16,
    "hudHeight": 60,
    "topPadding": 20,
    "foundationSpacing": 0.7
  },
  "animations": {
    "snapDuration": 250,
    "shakeDuration": 200,
    "shakeAmplitude": 8
  },
  "hud": {
    "fontSize": {
      "mobile": "18px",
      "desktop": "20px"
    },
    "buttonSize": {
      "mobile": 64,
      "desktop": 72
    },
    "showMoveCounter": true
  }
}
```

**`config/asset-config.json`** - NEW - Asset paths
```json
{
  "backgrounds": {
    "gameplay": "./assets/backgrounds/Background_Gameplay_Default.png",
    "radialGradient": "./assets/backgrounds/RadialGradient_02.png"
  },
  "cards": {
    "back": "./assets/cards/Card_Back.png",
    "front": "./assets/cards/Card_Front.png",
    "shadow": "./assets/cards/Card_Shadow.png",
    "suits": {
      "H": "./assets/cards/Card_Suit_Heart.png",
      "D": "./assets/cards/Card_Suit_Diamond.png",
      "C": "./assets/cards/Card_Suit_Club.png",
      "S": "./assets/cards/Card_Suit_Spade.png"
    },
    "ranks": {
      "red": {
        "1": "./assets/cards/Card_Red_1.png",
        "2": "./assets/cards/Card_Red_2.png",
        ...
      },
      "black": {
        ...
      }
    }
  },
  "ui": {
    "buttonUndo": "./assets/backgrounds/Button_Undo.png"
  }
}
```

**`config/network-config.json`** - NEW - Ad network settings
```json
{
  "network": "applovin",
  "minInteractions": 3,
  "storeUrls": {
    "ios": "https://apps.apple.com/app/your-game",
    "android": "https://play.google.com/store/apps/details?id=com.your.game",
    "fallback": "https://example.com/store"
  }
}
```

### 1.2 Create Config Loader
**`src/config/ConfigLoader.js`** - NEW
- Load all config files
- Merge configs with defaults
- Validate config values
- Export unified config object

### 1.3 Create Constants File
**`src/config/Constants.js`** - NEW
- Card suits, ranks
- Game rules constants
- Magic number replacements

## Phase 2: Remove Asset Checks

### 2.1 Update Renderer.js
Remove all conditional checks for assets:
- Line 122: `if (this.assets.background)` → Always use asset
- Line 144: `if (this.assets.radialGradient)` → Always use asset
- Line 221: `if (this.assets.shadow)` → Always use asset
- Line 312: `if (this.assets.shadow)` → Always use asset
- Line 339: `if (this.assets.shadow)` → Always use asset
- Line 369: `if (this.assets.cardFront)` → Always use asset
- Line 463: `if (this.assets.cardBack)` → Always use asset
- Line 780: `if (this.assets.shadow)` → Always use asset

Remove all `else` blocks with placeholder code.

### 2.2 Simplify Asset Loading
Update index.html:
- Remove `img.onerror` handlers that silently ignore failures
- Add proper error handling that fails fast
- Use asset-config.json for paths

## Phase 3: Rename Turkish Variables

### 3.1 Code Changes
- Renderer.js:435: `// NO BOTTOM CORNERS (Karo 5 style)` → `// NO BOTTOM CORNERS (Diamond card style)`

### 3.2 Code Review
- Search for any other Turkish comments or variable names
- Ensure all code is in English

## Phase 4: Refactor Magic Numbers

### 4.1 Create Visual Config Integration
**Update classes to use visual-config.json:**

**Renderer.js:**
- Extract all hardcoded dimensions to config
- Extract all color values to config
- Extract animation durations to config

**HUD.js:**
- Extract font sizes to config
- Extract button sizes to config
- Extract colors to config

**InputHandler.js:**
- Extract drag threshold to config
- Extract tap time threshold to config

### 4.2 Replace Inline Values
Replace all magic numbers with config references:
```javascript
// Before:
this.cardBorderRadius = Math.max(6, Math.floor(this.cardWidth * 0.08));

// After:
this.cardBorderRadius = Math.max(6, Math.floor(this.cardWidth * this.config.theme.cards.borderRadius));
```

## Phase 5: Improve Architecture

### 5.1 Separate Concerns
**Create new files:**
- `src/utils/ColorUtils.js` - Color manipulation (from HUD.js)
- `src/utils/LayoutCalculator.js` - Layout calculations (from Renderer.js)
- `src/utils/AssetLoader.js` - Asset loading logic (from index.html)

### 5.2 Refactor Main Game Class
**Update index.html Game class:**
- Move asset loading to AssetLoader
- Move config loading to ConfigLoader
- Simplify initialization logic

### 5.3 Update Renderer
- Remove layout calculation logic → use LayoutCalculator
- Accept config in constructor
- Remove updateDimensions complexity

### 5.4 Update HUD
- Accept config in constructor
- Remove hardcoded values
- Use config for all visual settings

## Phase 6: Code Quality

### 6.1 Consistent Naming
- Ensure camelCase for variables and functions
- Ensure PascalCase for classes
- Remove any inconsistencies

### 6.2 Add JSDoc Comments
Add documentation to:
- All public methods
- All classes
- Complex algorithms

### 6.3 Error Handling
- Add proper error messages
- Fail fast on missing assets
- Validate config on load

## Phase 7: File Organization

### 7.1 New Structure
```
/src
  /config
    ConfigLoader.js (NEW)
    Constants.js (NEW)
  /core
    Card.js
    GameState.js
    GameRules.js
    LevelParser.js
    Renderer.js
    InputHandler.js
  /networks
    AdNetworkInterface.js
    AppLovinAdapter.js
  /ui
    HUD.js
  /utils (NEW)
    AssetLoader.js
    ColorUtils.js
    LayoutCalculator.js
/config
  game-config.json (exists)
  visual-config.json (NEW)
  asset-config.json (NEW)
  network-config.json (NEW)
```

## Implementation Order

1. ✅ Create all new config files
2. ✅ Create ConfigLoader.js
3. ✅ Create Constants.js
4. ✅ Create utility files (ColorUtils, LayoutCalculator, AssetLoader)
5. ✅ Update Renderer.js - remove asset checks, use config
6. ✅ Update HUD.js - use config
7. ✅ Update InputHandler.js - use config
8. ✅ Update index.html - use new loaders
9. ✅ Rename Turkish references
10. ✅ Test all functionality
11. ✅ Add JSDoc comments
12. ✅ Final code review

## Benefits

✅ **Maintainability**: All configs in one place
✅ **Scalability**: Easy to add new themes/settings
✅ **Clarity**: No magic numbers, clear intentions
✅ **Performance**: No redundant asset checks
✅ **Professionalism**: Clean, well-organized code
✅ **Flexibility**: Easy to customize for different networks
✅ **Reliability**: Fail fast on missing assets

## Breaking Changes

⚠️ **None** - All changes are internal refactoring
✅ External behavior remains identical
✅ Backward compatible with existing assets

## Testing Checklist

- [ ] Game loads correctly
- [ ] All assets display properly
- [ ] Card dragging works
- [ ] Animations smooth
- [ ] HUD displays correctly
- [ ] Timer works
- [ ] Win/loss conditions work
- [ ] Responsive on mobile and desktop
- [ ] No console errors
- [ ] Ad network integration works
