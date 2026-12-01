import type { KingdomId } from '../../types/kingdom';

/**
 * The user's heraldry sheet, cut into transparent PNGs (public/heraldry):
 * a hanging banner and a matching shield for each of the eight arms.
 */
export const ARMS = [
  'lion-red',
  'lion-blue',
  'tree-green',
  'stag-black',
  'eagle-purple',
  'cross-cream',
  'mountain-blue',
  'tower-brown',
] as const;
export type Arms = (typeof ARMS)[number];

/** Which arms each realm bears, matched to its realm colour and lands. */
export const KINGDOM_ARMS: Record<KingdomId, Arms> = {
  ardenhal: 'lion-red', // crimson realm, the royal lion
  saltmere: 'tree-green', // green coast and farmland
  draven: 'mountain-blue', // slate-blue march of the mountain passes
};

export const crestSrc = (arms: Arms) => `/heraldry/crest-${arms}.png`;
export const bannerSrc = (arms: Arms) => `/heraldry/banner-${arms}.png`;

/** The shield of a realm, or undefined for a realm without assigned arms. */
export const kingdomCrest = (id: KingdomId): string | undefined => {
  const arms = KINGDOM_ARMS[id];
  return arms ? crestSrc(arms) : undefined;
};
/** The hanging banner of a realm, or undefined for a realm without assigned arms. */
export const kingdomBanner = (id: KingdomId): string | undefined => {
  const arms = KINGDOM_ARMS[id];
  return arms ? bannerSrc(arms) : undefined;
};
