import {
  Armchair,
  CalendarHeart,
  Coffee,
  Coins,
  Flame,
  Globe2,
  House,
  HeartHandshake,
  MessageCircleHeart,
  Moon,
  MoonStar,
  Plane,
  Shuffle,
  Sun,
  UtensilsCrossed,
  Users,
  Wine,
  type LucideIcon,
} from 'lucide-react';

import type { Tint } from './tints';

export { TINT_BG, type Tint } from './tints';

export interface Theme {
  icon: LucideIcon;
  tint: Tint;
}

/** A This or that set: its own tint for the left side and a second one for the right, so the two choices never look alike. */
export interface SetTheme extends Theme {
  pair: Tint;
}

const FALLBACK: Theme = { icon: MessageCircleHeart, tint: 'blush' };

/** This or that sets: one picture and colour each. Unknown ids fall back, so a new set never breaks the page. */
const SET_THEMES: Record<string, SetTheme> = {
  'date-night': { icon: Wine, tint: 'blush', pair: 'lilac' },
  food: { icon: UtensilsCrossed, tint: 'peach', pair: 'mint' },
  home: { icon: Armchair, tint: 'mint', pair: 'butter' },
  travel: { icon: Plane, tint: 'sky', pair: 'peach' },
  us: { icon: HeartHandshake, tint: 'lilac', pair: 'blush' },
  weekend: { icon: Sun, tint: 'butter', pair: 'sky' },
};

const PACK_THEMES: Record<string, Theme> = {
  everyday: { icon: MessageCircleHeart, tint: 'blush' },
  'would-you-rather': { icon: Shuffle, tint: 'butter' },
  deep: { icon: Moon, tint: 'lilac' },
  'future-us': { icon: CalendarHeart, tint: 'sky' },
  'long-distance': { icon: Globe2, tint: 'mint' },
  'money-home': { icon: Coins, tint: 'peach' },
  flirty: { icon: Flame, tint: 'blush' },
  'late-night': { icon: MoonStar, tint: 'sky' },
  'getting-to-know': { icon: Coffee, tint: 'peach' },
  'best-friends': { icon: Users, tint: 'butter' },
  siblings: { icon: House, tint: 'mint' },
};

export const setTheme = (id: string): SetTheme => SET_THEMES[id] ?? { ...FALLBACK, pair: 'lilac' };
export const packTheme = (id: string): Theme => PACK_THEMES[id] ?? FALLBACK;
