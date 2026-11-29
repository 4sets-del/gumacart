import { Platform } from 'react-native';

// Desktop layout for the web version on wide screens (computers): a top
// navigation bar instead of bottom tabs, wide pages for Home, listings and
// Messages, and a centred column for everything else. Phones, and narrow
// browser windows, keep the phone design. Decided once when the page loads.
export const IS_DESKTOP = Platform.OS === 'web'
  && typeof window !== 'undefined' && window.innerWidth >= 1000;

// Widest a page gets on a big screen.
export const PAGE_MAX = 1200;
// Width of the centred column for screens designed for phones (forms,
// settings, profiles). Screens that size things from Dimensions get this.
export const COLUMN_WIDTH = 640;
// Usable page width right now (desktop only): window minus side margins.
export const PAGE_WIDTH = IS_DESKTOP ? Math.min(window.innerWidth - 48, PAGE_MAX) : 0;
// Height of the desktop top navigation bar.
export const NAV_HEIGHT = 68;
