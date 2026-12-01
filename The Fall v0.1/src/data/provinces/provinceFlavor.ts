import type { ProvinceId } from '../../types/province';

/**
 * Descriptive flavour for the province hover card: population, area and notable
 * raw materials. Display only. No game system reads these values.
 */
export type RawMaterial = 'grain' | 'wood' | 'stone';

export interface ProvinceFlavor {
  population: number;
  /** Square kilometres. */
  area: number;
  materials: RawMaterial[];
  /** The material the province is best known for (highlighted). */
  main: RawMaterial;
}

export const PROVINCE_FLAVOR: Record<ProvinceId, ProvinceFlavor> = {
  ardenhal_crown: { population: 24860, area: 1460, materials: ['grain', 'wood', 'stone'], main: 'grain' },
  thornfield: { population: 15320, area: 1720, materials: ['grain', 'wood'], main: 'grain' },
  greenvale: { population: 13940, area: 1610, materials: ['grain', 'wood'], main: 'grain' },
  highwatch: { population: 12430, area: 1280, materials: ['grain', 'wood', 'stone'], main: 'stone' },
  saltmere: { population: 18750, area: 1190, materials: ['grain', 'wood'], main: 'wood' },
  brightwater: { population: 14610, area: 1540, materials: ['grain', 'wood'], main: 'grain' },
  ambermoor: { population: 11280, area: 1380, materials: ['grain', 'wood'], main: 'wood' },
  gullhaven: { population: 9870, area: 1050, materials: ['grain', 'wood'], main: 'wood' },
  draven_hold: { population: 16420, area: 1330, materials: ['grain', 'wood', 'stone'], main: 'stone' },
  ironridge: { population: 8960, area: 1240, materials: ['wood', 'stone'], main: 'stone' },
  grimpass: { population: 6310, area: 1690, materials: ['wood', 'stone'], main: 'stone' },
  copperdeep: { population: 9540, area: 1470, materials: ['grain', 'stone'], main: 'stone' },
};
