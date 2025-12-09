# Visual Style Guide - Modern Mobile Casual Solitaire

## Overview
This document describes the visual refactoring from an ad-style playable to a modern mobile casual game.

## Design Philosophy

### From: Ad-Style Playable
- ❌ Flat, minimal design
- ❌ Black bar at top
- ❌ "Install Now" CTA prominent
- ❌ Cards stuck to top edge
- ❌ Huge empty space
- ❌ Banner ad aesthetic

### To: Modern Mobile Game
- ✅ Chunky, colorful, friendly design
- ✅ Pill-shaped HUD elements
- ✅ In-game "New Game" button
- ✅ Proper spacing and breathing room
- ✅ Cards fill screen appropriately
- ✅ Mobile game aesthetic

---

## Visual Components

### 1. Background
**Style**: Green felt casino texture
- **Color**: Radial gradient from `#2d8659` (center) to `#1e5a3a` (edges)
- **Texture**: Subtle pixel pattern for fabric feel
- **Asset Replacement**: `assets/backgrounds/green_felt.png` (1080x1920)

### 2. Cards

#### Card Fronts
- **Base**: White with rounded corners (8px radius)
- **Border**: Light gray inner border for depth
- **Shadow**: Soft drop shadow (8px blur, 4px down offset, 30% opacity)
- **Rank**: Large, bold text in corners (top-left, bottom-right rotated)
  - Font size: 28% of card width
  - Colors: Red `#E63946` (hearts/diamonds), Dark `#1d1d1d` (clubs/spades)
- **Suit**: Large center symbol (60% of card width)
- **Corner Suits**: Small suit symbol below rank

#### Card Backs
- **Base**: Blue gradient `#5BA3E8` to `#3A7FBD`
- **Pattern**: Diagonal white lines (25% opacity)
- **Border**: White 3px border, 2px inset
- **Corners**: Rounded (8px radius)
- **Shadow**: Same as front cards

#### Empty Slots
- **Background**: Semi-transparent dark overlay (15% black)
- **Border**: Subtle outline (25% black)
- **Icons**: Faded suit symbols for foundations (20% opacity, colored)

### 3. HUD Elements

#### Timer Pill (Top-Left)
- **Position**: 16px from top, 16px from left
- **Background**: Semi-transparent green gradient with backdrop blur
  - Colors: `rgba(45, 134, 89, 0.85)` to `rgba(30, 90, 58, 0.85)`
- **Border Radius**: 24px (full pill shape)
- **Shadow**: `0 4px 12px rgba(0, 0, 0, 0.25)`
- **Text**: White, bold, 18-20px, with text shadow

#### Stats Pill (Top-Right)
- **Position**: 16px from top, 16px from right
- **Style**: Same as timer pill
- **Content**: Move counter with small label text

### 4. Bottom Buttons

#### Primary Button (Center)
- **Label**: "New Game" (in-game feel, not "Install Now")
- **Size**: 20px padding vertical, 64px horizontal
- **Background**: Green gradient `#7FD45B` to `#5BAB3A`
- **Border Radius**: 50px (full pill)
- **Shadow**: Layered
  - Drop: `0 6px 16px rgba(0, 0, 0, 0.3)`
  - Inset: `0 -3px 0 rgba(0, 0, 0, 0.2)` (3D depth)
- **Text**: White, bold, 26px, letter-spacing 0.5px
- **Interaction**: Press down effect (2px translate on click)

#### Circular Buttons (Pause & Undo)
- **Size**: 72px diameter
- **Background**: Blue gradient `#5BA3E8` to darker
- **Shadow**: Same layered approach as primary
- **Icons**:
  - Pause: `❚❚` (28px, white)
  - Undo: `↶` (28px, white)
- **Label**: Small text below icon (11px, white)
- **Interaction**: Scale + translate on press

### 5. Layout & Spacing

#### Margins
- Screen edges: 16-24px
- Between cards: 6-12px (scales with screen)
- Between HUD and cards: 20px breathing room

#### Card Area
- **Top**: Below HUD (60-80px from top)
- **Foundations**: 4 slots centered, with stock/waste to the right
- **Tableau**: 7 columns, centered horizontally
- **Stack Offset**: 25% of card height (highly visible)

#### Proportions
- Cards use ~60% of screen height for play area
- Bottom ~20% for button controls
- Top ~10-15% for HUD
- Natural breathing room throughout

---

## Current Placeholder Implementation

### What's Using Placeholders
1. **Background**: Canvas gradient + pixel pattern (replace with texture image)
2. **Cards**: Canvas-drawn rounded rectangles (replace with sprite)
3. **Suit Symbols**: Unicode text `♥ ♦ ♣ ♠` (replace with icon sprites)
4. **Button Backgrounds**: CSS gradients (can replace with 9-slice sprites)
5. **Icons**: Unicode/emoji `❚❚ ↶` (replace with proper icons)

### What's Production-Ready
1. **Layout system**: Responsive, mobile-first
2. **Interaction**: Touch/drag, button press effects
3. **Animations**: Smooth transitions and hover states
4. **Game logic**: Fully functional Klondike Solitaire

---

## Asset Integration Guide

### To Replace Placeholders:

1. **Load assets** in `index.html` (around line 153-163):
```javascript
const assetPaths = {
  background: './assets/backgrounds/green_felt.png',
  cardFront: './assets/cards/card_front_white.png',
  cardBack: './assets/cards/card_back_blue.png',
  cardShadow: './assets/cards/card_shadow.png',
  suitH: './assets/cards/suit_heart.png',
  suitD: './assets/cards/suit_diamond.png',
  suitC: './assets/cards/suit_club.png',
  suitS: './assets/cards/suit_spade.png',
  // Add more as needed
};
```

2. **Assets are referenced** in:
   - [src/core/Renderer.js](src/core/Renderer.js) - Card and background rendering
   - [src/ui/HUD.js](src/ui/HUD.js) - Button and HUD elements

3. **Fallback behavior**: If asset fails to load, placeholder visuals are used automatically

---

## Color Palette

### Primary Colors
- **Green Felt**: `#2d8659` (light) to `#1e5a3a` (dark)
- **Card White**: `#ffffff` with `#e0e0e0` border
- **Card Blue**: `#5BA3E8` to `#3A7FBD`

### Accent Colors
- **Button Green**: `#7FD45B` to `#5BAB3A`
- **Button Blue**: `#5BA3E8` to darker
- **Red Suits**: `#E63946`
- **Black Suits**: `#1d1d1d`

### UI Elements
- **HUD Pills**: `rgba(45, 134, 89, 0.85)`
- **Text**: `#ffffff` with shadows
- **Shadows**: `rgba(0, 0, 0, 0.3)` at various opacities

---

## Typography

### Current (Placeholder)
- **Font Family**: Arial, sans-serif
- **Card Ranks**: Bold, 28% card width
- **Button Text**: Bold, 22-26px
- **HUD Text**: Bold, 18-20px
- **Labels**: Regular, 11-12px, uppercase

### Recommended
Replace with custom casual game font (see `ASSET_REQUIREMENTS.json`)

---

## Responsive Behavior

### Mobile (< 768px)
- Cards: Smaller but still chunky
- Buttons: 64px circular, 16px padding on primary
- HUD: 18px font size
- Margins: 16px

### Desktop (≥ 768px)
- Cards: Larger and more readable
- Buttons: 72px circular, 20px padding on primary
- HUD: 20px font size
- Margins: 24px

---

## Summary of Changes

| Element | Before | After |
|---------|--------|-------|
| Background | Dark teal `#1a4d32` | Green felt `#2d8659` gradient |
| Cards | Flat, small | Chunky, rounded, shadowed |
| HUD | Black bar across top | Pill-shaped elements top corners |
| CTA Button | "Install Now" (ad-style) | "New Game" (game-style) |
| Layout | Cards at very top | Proper spacing, 60% play area |
| Buttons | Flat, thin | Chunky, 3D, tactile |
| Style | Advertisement | Mobile Casual Game |

---

See [ASSET_REQUIREMENTS.json](ASSET_REQUIREMENTS.json) for complete asset list and integration details.
