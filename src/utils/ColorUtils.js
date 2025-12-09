/**
 * ColorUtils
 * Utility functions for color manipulation
 */

class ColorUtils {
  /**
   * Darken or lighten a hex color
   * @param {string} color - Hex color (e.g., '#5BA3E8')
   * @param {number} amount - Amount to adjust (-1 to 1, negative = darken, positive = lighten)
   * @returns {string} Adjusted hex color
   */
  static adjustColor(color, amount) {
    const hex = color.replace('#', '');
    const num = parseInt(hex, 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount * 255));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amount * 255));
    const b = Math.max(0, Math.min(255, (num & 0x0000FF) + amount * 255));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }

  /**
   * Convert hex color to RGBA
   * @param {string} hex - Hex color (e.g., '#5BA3E8')
   * @param {number} alpha - Alpha value (0-1)
   * @returns {string} RGBA color string
   */
  static hexToRGBA(hex, alpha = 1) {
    const cleanHex = hex.replace('#', '');
    const num = parseInt(cleanHex, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Create a gradient string for canvas
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {number} x - Start X
   * @param {number} y - Start Y
   * @param {number} width - Width
   * @param {number} height - Height
   * @param {string} startColor - Start color
   * @param {string} endColor - End color
   * @returns {CanvasGradient} Gradient object
   */
  static createLinearGradient(ctx, x, y, width, height, startColor, endColor) {
    const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
    gradient.addColorStop(0, startColor);
    gradient.addColorStop(1, endColor);
    return gradient;
  }

  /**
   * Create a radial gradient for canvas
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {number} centerX - Center X
   * @param {number} centerY - Center Y
   * @param {number} radius - Radius
   * @param {string} centerColor - Center color
   * @param {string} edgeColor - Edge color
   * @returns {CanvasGradient} Gradient object
   */
  static createRadialGradient(ctx, centerX, centerY, radius, centerColor, edgeColor) {
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    gradient.addColorStop(0, centerColor);
    gradient.addColorStop(1, edgeColor);
    return gradient;
  }
}

export default ColorUtils;
