import { ACTIVE_THEME } from './theme';

// Colors are read from the active palette when each helper runs, so they
// follow light/dark mode.
const palette = () => ACTIVE_THEME.colors;

// The marketplace categories. `name` is what gets stored on listing docs.
export const CATEGORIES = [
  { name: 'Food & Drinks',       emoji: '🥗', tint: '#FFF1E0', color: '#EA580C' },
  { name: 'Clothes & Fashion',   emoji: '👕', tint: '#E6F0FA', color: '#2563EB' },
  { name: 'Academic',            emoji: '📚', tint: '#E8F4EC', color: '#16A34A' },
  { name: 'Electronics',         emoji: '💻', tint: '#EEE9FA', color: '#7C3AED' },
  { name: 'Personal Belongings', emoji: '🎒', tint: '#FDECEC', color: '#E11D48' },
  { name: 'Crafts & Handmade',   emoji: '🎨', tint: '#FFF6D9', color: '#CA8A04' },
  { name: 'Services',            emoji: '🔧', tint: '#E3F4F4', color: '#0D9488' },
  { name: 'Others',              emoji: '📦', tint: '#F1F4F2', color: '#64748B' },
];

// Listings created before the category change still carry the old names.
const LEGACY_CATEGORIES = {
  Clothing: 'Clothes & Fashion',
  Books: 'Academic',
  Furniture: 'Others',
  Sports: 'Others',
};

export function normalizeCategory(category) {
  if (!category) return '';
  return LEGACY_CATEGORIES[category] || category;
}

// Soft background for a category: the pastel tint in light mode, a faint
// wash of the category color in dark mode.
export function categoryTint(cat) {
  return palette().isDark ? `${cat.color}2E` : cat.tint;
}

export function categoryMeta(category) {
  const name = normalizeCategory(category);
  return CATEGORIES.find((c) => c.name === name) || CATEGORIES[CATEGORIES.length - 1];
}

export const LISTING_TYPES = {
  sell:   { label: 'For Sale',    badge: 'FOR SALE' },
  buy:    { label: 'Looking For', badge: 'LOOKING FOR' },
  barter: { label: 'Barter',   badge: 'BARTER' },
  donate: { label: 'Free',     badge: 'FREE' },
};

// How a finished deal is worded for each listing type. "Mark as sold" only
// fits For Sale: a Looking For post is done when the poster *found* the item
// (they're the buyer), a barter is exchanged, a donation is given away.
// The listing status is "sold" for all of them.
export const DEAL_WORDS = {
  sell: {
    done: 'Sold', banner: 'SOLD', mark: 'Mark as Sold', one: 'Sold one',
    pickTitle: 'Who bought it?', skip: 'Skip, sold to someone else',
    pickSub: "We'll invite them to rate you, and let others who were interested know it's sold.",
    toWhom: (n) => `sold to ${n}`, rateNote: "They'll be asked to rate you.",
    chat: (item) => `✅ Marked "${item}" as sold to you. Salamat po!`,
    review: 'Bought', rateTitle: 'How was this purchase?',
  },
  buy: {
    done: 'Found', banner: 'FOUND', mark: 'Mark as Found', one: 'Got one',
    pickTitle: 'Who did you get it from?', skip: 'Skip, got it somewhere else',
    pickSub: "You'll be asked to rate them, and others who offered are told you found one.",
    toWhom: (n) => `got from ${n}`, rateNote: "You'll be asked to rate them.",
    chat: (item) => `✅ Got "${item}" from you. Salamat po!`,
    review: 'Bought', rateTitle: 'How was this purchase?',
  },
  barter: {
    done: 'Exchanged', banner: 'EXCHANGED', mark: 'Mark as Exchanged', one: 'Exchanged one',
    pickTitle: 'Who did you exchange with?', skip: 'Skip, exchanged with someone else',
    pickSub: "We'll invite them to rate the exchange, and let others who were interested know it's done.",
    toWhom: (n) => `exchanged with ${n}`, rateNote: "They'll be asked to rate the exchange.",
    chat: (item) => `✅ Marked "${item}" as exchanged with you. Salamat po!`,
    review: 'Exchanged', rateTitle: 'How was the exchange?',
  },
  donate: {
    done: 'Given away', banner: 'GIVEN', mark: 'Mark as Given', one: 'Gave one',
    pickTitle: 'Who did you give it to?', skip: 'Skip, given to someone else',
    pickSub: "We'll invite them to rate you, and let others who were interested know it's been given away.",
    toWhom: (n) => `given to ${n}`, rateNote: "They'll be asked to rate you.",
    chat: (item) => `✅ Marked "${item}" as given to you. Salamat po!`,
    review: 'Received', rateTitle: 'How was it?',
  },
};
export const dealWords = (type) => DEAL_WORDS[type] || DEAL_WORDS.sell;

// Label, badge text and colors for a listing type (sell/buy/barter/donate).
export function typeMeta(type) {
  const key = LISTING_TYPES[type] ? type : 'sell';
  const c = palette();
  return { ...LISTING_TYPES[key], color: c[key], bg: c[`${key}Bg`] };
}

export function listingImage(item) {
  return item?.images?.[0] || item?.image || null;
}

export function listingTitle(item) {
  return item?.name || item?.title || 'Untitled';
}

// Highest price (or "Looking For" budget) a listing may have: enough for
// laptops and phones, and it keeps joke prices off the marketplace.
export const MAX_PRICE = 1000000;

// Text + color for the price line of a listing card.
export function priceLabel(item) {
  if (item.type === 'donate') return { text: 'FREE', color: palette().donate };
  if (item.type === 'barter') return { text: 'For Barter', color: palette().barter };
  if (item.type === 'buy') {
    return item.price
      ? { text: `Budget ₱${Number(item.price).toLocaleString()}`, color: palette().buy }
      : { text: 'Looking For', color: palette().buy };
  }
  return { text: item.price != null ? `₱${Number(item.price).toLocaleString()}` : '₱—', color: palette().primary };
}

// When a listing went live on the marketplace, in ms: its first approval or
// last renewal (listedAt), so a listing approved days after it was written
// still counts as new. Older listings fall back to when they were posted.
// The on-phone cache stores plain numbers (listedAtMs / createdAtMs).
// Null if unknown.
export function listedMs(item) {
  const ts = item?.listedAt || item?.createdAt;
  if (ts?.toMillis) return ts.toMillis();
  return item?.listedAtMs || item?.createdAtMs || null;
}

// Compact age for cards: "Just now", "5m", "3h", "2d", then a short date.
export function shortTimeAgo(date) {
  if (!date) return '';
  const d = date?.toDate ? date.toDate() : new Date(date);
  const minutes = Math.floor((Date.now() - d.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// Shared listing links are web links, so Messenger / Facebook make them
// tappable. On Android they open the app (App Links: hosting/.well-known);
// otherwise the page from the listingPage function offers to open it.
export const SHARE_LINK_BASE = 'https://gumacartfinal.web.app';
export const listingShareUrl = (id) => `${SHARE_LINK_BASE}/listing/${id}`;
