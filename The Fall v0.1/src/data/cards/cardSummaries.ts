import type { CardDefinitionId } from '../../types/card';

/**
 * One short, concrete line per decree: what it is for, in plain words.
 * Shown under the numbers on the card. Display only.
 */
export const CARD_SUMMARY: Record<CardDefinitionId, string> = {
  tax_reform: 'Quick gold for a little unrest.',
  recruit_knights: 'Buy soldiers with gold.',
  suppress_revolt: 'Spend troops to restore order.',
  open_royal_granaries: 'Feed the people from the stores: big stability boost.',
  purchase_grain: 'Turn gold into food.',
  raise_levy: 'Many soldiers fast, but the people resent it.',
  siege_preparations: 'Stronger assault on the city you are besieging.',
  noble_negotiations: 'Win the nobles over to your crown.',
  spy_network: "See a rival's strength for 3 years.",
  emergency_tax: 'Lots of gold now, heavy unrest.',
  royal_audience: 'Cheap boost to your standing.',
  harvest_festival: 'Spend food to lift the mood.',
  debase_coinage: 'Gold now, at the cost of your name.',
  sell_crown_lands: 'Big gold, but the crown looks weaker.',
  trade_charter: 'Profitable trade through your port.',
  hire_mercenaries: 'Many soldiers at once, for a lot of gold.',
  fortify_border: 'One of your provinces gets stronger walls.',
  local_charter: 'Calm one restless province.',
  royal_progress: 'Visit a province: more order there and more standing.',
  sabotage: 'Weaken an enemy province before you attack.',
  incite_unrest: 'Shake a rival kingdom from within.',
  bribe_officials: 'Gold for order and standing.',
  grain_requisition: 'Seize food from the villages.',
  pardon_rebels: 'Mercy: order rises in every province.',
  drill_the_host: 'Train more soldiers.',
  marriage_alliance: 'Win a rival kingdom as a friend.',
  monastic_granaries: 'Cheap food from the monasteries.',
  war_council: 'Better odds in your next battle.',
};
