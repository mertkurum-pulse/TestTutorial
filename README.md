# Klondike Solitaire Playable Ad

HTML5 playable ad implementation for Klondike Solitaire, optimized for AppLovin and other mobile ad networks. Shares level data structure with Unity version for consistency.

## Project Overview

Lightweight (<2MB) vanilla HTML5 Canvas implementation designed for mobile playable ads with:
- **Shared level format** - Same pipe-delimited seed structure as Unity game
- **Mid-game support** - Start from any game state (initial or mid-game)
- **Network-agnostic** - Separated ad network integration from core gameplay
- **Config-driven builds** - Single config file controls gameplay, timing, and network settings
- **Responsive design** - Optimized for portrait and landscape orientations on all mobile devices
- **Touch-first** - Native touch support with drag-and-drop card interactions

## Level Data Format

Pipe-delimited format: `|f1|f2|f3|f4|stock|t1|t2|t3|t4|t5|t6|t7|`

- **Positions 0-3**: Foundation piles (Ace to King, same suit)
- **Position 4**: Stock pile (face-down cards to be drawn)
- **Positions 5-11**: Tableau columns (7 columns, alternating colors descending)

**Note:** Waste pile is not included in the seed format as it starts empty and is populated at runtime when cards are drawn from stock.

### Card Format
- `4D(d)` - 4 of Diamonds, face-down
- `KC(u)` - King of Clubs, face-up
- `10H(u)` - 10 of Hearts, face-up
- `AS(d)` - Ace of Spades, face-down

### Suits
- `H` - Hearts (♥)
- `D` - Diamonds (♦)
- `C` - Clubs (♣)
- `S` - Spades (♠)

### Ranks
- `A` - Ace, `2-10` - Number cards, `J` - Jack, `Q` - Queen, `K` - King

### Example Seed
```
|||||4D(d),6C(d),3S(d),JC(d),JH(d),10C(d),2S(d),3C(d),KS(d),QH(d),2C(d),7H(d),3H(d),10D(d),6D(d),8S(d),4S(d),7C(d),5H(d),9D(d),KH(d),KD(d),AC(d),7D(d)||KC(u)|JS(d),QD(u)|2D(d),AD(d),10H(u)|AH(d),JD(d),9H(d),3D(u)|5C(d),2H(d),AS(d),10S(d),8D(u)|6S(d),8H(d),QS(d),QC(d),8C(d),7S(u)|9S(d),4C(d),5D(d),5S(d),4H(d),9C(d),6H(u)|
```

## Project Structure

```
/assets
  /cards/          - Card sprite assets (back, empty, suits)
  /backgrounds/    - Background textures
/src
  /core/           - Game engine (state, rules, renderer)
    Card.js        - Card data model
    GameState.js   - Game state management
    LevelParser.js - Parse pipe-delimited seeds
    GameRules.js   - Move validation, win detection
    Renderer.js    - Canvas rendering engine
    InputHandler.js - Touch/mouse interaction
  /networks/       - Ad network integrations
    AdNetworkInterface.js - Abstract adapter interface
    AppLovinAdapter.js    - AppLovin MRAID integration
  /ui/             - UI components
    HUD.js         - Timer, score, move counter
/config
  game-config.json - Game configuration
/build
  bundle.js        - Build script (inline assets, minify)
/dist              - Production output (generated)
  index.html       - Single-file playable ad
```

## Configuration Schema

`config/game-config.json`:

```json
{
  "levelSeed": "|||||4D(d),...|KC(u)|...",
  "timerSeconds": 300,
  "autoCollectAnimationMs": 100,
  "network": "applovin",
  "showMoveCounter": true,
  "pauseOnDrag": false,
  "drawCount": 3,
  "showUndo": false,
  "showHint": false
}
```

### Config Options

- `levelSeed` (string) - Pipe-delimited game state
- `timerSeconds` (number) - Game duration, 0 = infinite
- `autoCollectAnimationMs` (number) - Auto-collect delay per card, 0 = instant
- `network` (string) - Ad network: `applovin`, `ironsource`, `unity`, `test`
- `showMoveCounter` (boolean) - Display move counter in HUD
- `pauseOnDrag` (boolean) - Pause timer during card drag
- `drawCount` (number) - Cards drawn from stock (1 or 3)
- `showUndo` (boolean) - Show undo button
- `showHint` (boolean) - Show hint button

## Game Rules

### Tableau
- Build down in alternating colors (red/black)
- Only Kings can fill empty columns
- Face-down cards flip when exposed

### Foundations
- Build up by suit (A → 2 → 3 → ... → K)
- Start with Ace of each suit

### Stock/Waste
- Tap stock to draw cards (1 or 3 based on config)
- Unlimited stock cycling

### Auto-Collect
Triggers when:
- All tableau cards are face-up AND
- Waste is empty AND
- Stock is empty

### Win Conditions
- All 52 cards in foundations, OR
- Timer expires (if configured)

## Development

### Prerequisites
- Node.js 16+
- npm or yarn

### Setup
```bash
npm install
```

### Development Server
```bash
npm run dev
```
Opens local server at `http://localhost:8080` with live reload.

### Build
```bash
npm run build
```
Generates optimized `dist/index.html` with inlined assets.

### Check Bundle Size
```bash
npm run size
```
Reports final HTML file size (target: <2MB for AppLovin).

## Build Process

1. **Asset optimization** - Compress PNGs, convert to base64
2. **JavaScript minification** - Terser with ES6+ support
3. **CSS inlining** - Critical styles embedded
4. **Single-file output** - All resources in one HTML file
5. **MRAID integration** - Network-specific API calls

## Ad Network Integration

### AppLovin
- MRAID 2.0+ support
- `mraid.open()` for install CTA
- End-card on win/timeout
- File size: <5MB (target <2MB)

**Compliance Features:**
- ✅ No first-tap store redirect (minimum 3 game interactions required)
- ✅ MRAID ready state check before API calls
- ✅ No external network requests (config embedded inline)
- ✅ All assets embedded as base64
- ✅ User interaction tracking
- ✅ Event tracking (game_won, game_timeout, cta_clicked)

### Future Networks
- IronSource - Planned
- Unity Ads - Planned
- Custom networks via `AdNetworkInterface`

## Testing

### Local Testing
```bash
npm run dev
```
Uses test adapter (no MRAID, simulated CTA).

### AppLovin Validator
Upload `dist/index.html` to AppLovin dashboard for validation.

### Mobile Testing
Use MRAID simulator or test on device via network share.

## Performance Targets

- **Bundle size**: <2MB (AppLovin: <5MB)
- **Load time**: <2s on 3G
- **FPS**: 60fps on mid-range mobile
- **Memory**: <50MB total allocation

## License

Proprietary - Internal use only
