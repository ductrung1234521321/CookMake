import { Dimensions, PixelRatio } from 'react-native';

// Get screen dimensions
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Base dimensions (iPhone 14 Pro as reference - 393 x 852)
const BASE_WIDTH = 393;
const BASE_HEIGHT = 852;

/**
 * Width percentage to pixel
 * @param percentage - Percentage of screen width (0-100)
 * @returns Responsive width in pixels
 */
export const wp = (percentage: number): number => {
    return (SCREEN_WIDTH * percentage) / 100;
};

/**
 * Height percentage to pixel
 * @param percentage - Percentage of screen height (0-100)
 * @returns Responsive height in pixels
 */
export const hp = (percentage: number): number => {
    return (SCREEN_HEIGHT * percentage) / 100;
};

/**
 * Font size scaling based on screen width
 * @param size - Base font size
 * @returns Scaled font size
 */
export const fs = (size: number): number => {
    const scale = SCREEN_WIDTH / BASE_WIDTH;
    const newSize = size * scale;
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * Responsive spacing scale
 * Use these for consistent spacing throughout the app
 */
export const spacing = {
    xs: wp(1),      // ~4px
    sm: wp(2),      // ~8px
    md: wp(4),      // ~16px
    lg: wp(6),      // ~24px
    xl: wp(8),      // ~32px
    xxl: wp(12),    // ~48px
    xxxl: wp(16),   // ~64px
};

/**
 * Responsive border radius
 */
export const borderRadius = {
    xs: wp(1),      // ~4px
    sm: wp(2),      // ~8px
    md: wp(3),      // ~12px
    lg: wp(4),      // ~16px
    xl: wp(5),      // ~20px
    xxl: wp(6),     // ~24px
    full: 9999,
};

/**
 * Responsive icon sizes
 */
export const iconSize = {
    xs: fs(16),
    sm: fs(20),
    md: fs(24),
    lg: fs(28),
    xl: fs(32),
    xxl: fs(40),
};

/**
 * Device breakpoints
 */
export const breakpoints = {
    isSmallDevice: SCREEN_WIDTH < 375,
    isMediumDevice: SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 768,
    isLargeDevice: SCREEN_WIDTH >= 768,
    isTablet: SCREEN_WIDTH >= 768,
};

/**
 * Max width for content on large screens
 */
export const maxContentWidth = Math.min(SCREEN_WIDTH, 600);

// Export screen dimensions
export { SCREEN_HEIGHT, SCREEN_WIDTH };

// Export base dimensions for reference
export { BASE_HEIGHT, BASE_WIDTH };

