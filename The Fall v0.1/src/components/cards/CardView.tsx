import type { KeyboardEvent } from 'react';
import { tr } from '../../i18n/i18n';
import type { CardCategory, CardDefinition, CardTargetKind } from '../../types/card';
import { CARD_SUMMARY } from '../../data/cards/cardSummaries';
import { CATEGORY_LABEL, costLines, effectLines, requirementText, type EffectIcon } from './formatCard';

interface CardViewProps {
  card: CardDefinition;
  selected?: boolean;
  playable?: boolean;
  /** Why the card cannot be played right now (shown small under the chips). */
  blockedReason?: string;
  onSelect?: () => void;
}

const TARGET_SHORT: Record<CardTargetKind, string> = {
  none: '',
  own_province: 'Your province',
  enemy_province: 'Enemy province',
  kingdom: 'Rival kingdom',
};

const RARITY_LABEL = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare' } as const;

/** Small engraved icon for each card category. */
export function CategoryIcon({ category }: { category: CardCategory }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (category) {
    case 'economy':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v8M9.5 10h4a2 2 0 0 1 0 4h-4" />
        </svg>
      );
    case 'military':
      return (
        <svg {...common}>
          <path d="M14.5 3H21v6.5L9 21.5 2.5 15z" />
          <path d="M5 13l6 6" />
        </svg>
      );
    case 'politics':
      return (
        <svg {...common}>
          <path d="M3 18h18L19 7l-4 5-3-7-3 7-4-5z" />
        </svg>
      );
    case 'intrigue':
      return (
        <svg {...common}>
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'society':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="3" />
          <circle cx="16" cy="8" r="3" />
          <path d="M2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 2-5 4-5s6 2 6 5" />
        </svg>
      );
    case 'crisis':
      return (
        <svg {...common}>
          <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z" />
        </svg>
      );
  }
}

/** Small icons for the cost/effect chips on a decree card. */
function ChipIcon({ icon }: { icon: EffectIcon }) {
  const p = { viewBox: '0 0 24 24', 'aria-hidden': true, className: 'chip__icon' } as const;
  switch (icon) {
    case 'gold':
      return (
        <svg {...p}>
          <g fill="currentColor" stroke="#2a1d0c" strokeWidth="0.8">
            <ellipse cx="12" cy="18" rx="7" ry="2.5" />
            <path d="M5 15.5V18c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-2.5" />
            <ellipse cx="12" cy="15.5" rx="7" ry="2.5" />
            <path d="M5 11v2.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V11" />
            <ellipse cx="12" cy="11" rx="7" ry="2.5" />
            <path d="M5 6.5V9c0 1.4 3.1 2.5 7 2.5S19 10.4 19 9V6.5" />
            <ellipse cx="12" cy="6.5" rx="7" ry="2.5" />
          </g>
        </svg>
      );
    case 'gold_up':
      return (
        <svg {...p}>
          <path d="M3 20h18M4 16l5-5 4 3 6-7M15 7h4v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'food':
      return (
        <svg {...p}>
          <path d="M12 22V9" stroke="currentColor" strokeWidth="1.6" />
          <g fill="currentColor">
            <path d="M12 9c-1.6-1-2.4-2.6-2.2-4.6 1.6.3 2.2 1.6 2.2 2.8 0-1.2.6-2.5 2.2-2.8.2 2-.6 3.6-2.2 4.6z" />
            <path d="M12 14c-2.2-.4-3.6-1.8-3.8-3.8 1.9 0 3.2.9 3.8 2.3.6-1.4 1.9-2.3 3.8-2.3-.2 2-1.6 3.4-3.8 3.8z" />
            <path d="M12 19c-2.2-.4-3.6-1.8-3.8-3.8 1.9 0 3.2.9 3.8 2.3.6-1.4 1.9-2.3 3.8-2.3-.2 2-1.6 3.4-3.8 3.8z" />
          </g>
        </svg>
      );
    case 'military':
    case 'swords':
      return (
        <svg {...p}>
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M14.5 17.5L3.5 6.5V3.5h3l11 11M9.5 17.5l11-11V3.5h-3l-11 11" />
            <path d="M12.8 19.2l6.4-6.4M15.5 17.5l3.5 3.5M11.2 19.2l-6.4-6.4M8.5 17.5L5 21" />
          </g>
        </svg>
      );
    case 'stability':
      return (
        <svg {...p}>
          <g fill="currentColor">
            <path d="M2.5 9.5L12 4l9.5 5.5z" />
            <rect x="3.5" y="9.5" width="17" height="1.6" />
            <rect x="5" y="11.6" width="2.2" height="7" />
            <rect x="9.3" y="11.6" width="2.2" height="7" />
            <rect x="12.5" y="11.6" width="2.2" height="7" />
            <rect x="16.8" y="11.6" width="2.2" height="7" />
            <rect x="3" y="19" width="18" height="2" />
          </g>
        </svg>
      );
    case 'legitimacy':
      return (
        <svg {...p}>
          <g fill="currentColor">
            <path d="M3 17.5L4.6 7l4.4 4.4L12 5l3 6.4L19.4 7 21 17.5z" />
            <rect x="3" y="18.2" width="18" height="2.3" rx="0.5" />
          </g>
        </svg>
      );
    case 'people':
      return (
        <svg {...p}>
          <g fill="currentColor">
            <circle cx="12" cy="7" r="3.2" />
            <path d="M5.5 20c0-4 2.9-6.6 6.5-6.6s6.5 2.6 6.5 6.6z" />
            <circle cx="5" cy="9" r="2.3" />
            <path d="M.5 19c0-3 1.9-5 4.5-5 1 0 1.9.3 2.6.8-1.4 1.3-2.3 3-2.5 4.2z" />
            <circle cx="19" cy="9" r="2.3" />
            <path d="M23.5 19c0-3-1.9-5-4.5-5-1 0-1.9.3-2.6.8 1.4 1.3 2.3 3 2.5 4.2z" />
          </g>
        </svg>
      );
    case 'shield':
      return (
        <svg {...p}>
          <path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 5.5v13.2c3-1.3 5-4 5-7.4V7.4z" fill="currentColor" />
        </svg>
      );
    case 'scroll':
      return (
        <svg {...p}>
          <path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2zM6 4a2 2 0 0 0-2 2v2h2M10 9h6M10 13h6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'peace':
      return (
        <svg {...p}>
          <path d="M5 21V3M5 4h12l-3 4 3 4H5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...p}>
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      );
  }
}

export function CardView({ card, selected = false, playable = true, blockedReason, onSelect }: CardViewProps) {
  const cost = costLines(card.cost);
  const effects = effectLines(card.effects);
  const requirements = card.requirements.map(requirementText);
  const onKey = (e: KeyboardEvent) => {
    if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <article
      className={[
        'card',
        'card--art',
        `card--${card.category}`,
        `card--${card.rarity}`,
        selected && 'card--selected',
        !playable && 'card--unplayable',
      ]
        .filter(Boolean)
        .join(' ')}
      tabIndex={0}
      role="button"
      aria-pressed={selected}
      aria-label={`${tr(CATEGORY_LABEL[card.category])}: ${tr(card.name)}${playable ? '' : ` (${tr('cannot be played now')})`}`}
      title={[
        tr(card.description),
        ...requirements.map((r) => tr(r)),
        card.target !== 'none' ? `${tr('Target')}: ${tr(TARGET_SHORT[card.target])}` : '',
      ]
        .filter(Boolean)
        .join('\n')}
      style={{ ['--art' as string]: `url(/cards/${card.category}.png)` }}
      onClick={onSelect}
      onKeyDown={onKey}
    >
      {/* The card is built from slices of the bought art: the crowned header with the
          category title, a band of the painting, a stretchable panel and the footer.
          Name, description and chips on the panel are live. */}
      <span className="card__slice card__slice--head" aria-hidden />
      <span className="card__slice card__slice--pic" aria-hidden />
      <div className="card__panel">
        <h3 className="card__name">{tr(card.name)}</h3>
        <ul className="card__fx">
          {cost.length === 0 && <li className="fx fx--free">{tr('Free')}</li>}
          {cost.map((c) => (
            <li key={c.resource} className="fx fx--cost">
              <ChipIcon icon={c.resource} />
              <span>{tr(c.text)}</span>
            </li>
          ))}
          {effects.map((e, i) => (
            <li key={i} className={`fx ${e.positive ? 'fx--up' : 'fx--down'}`}>
              <ChipIcon icon={e.icon} />
              <span>{tr(e.text)}</span>
            </li>
          ))}
        </ul>
        {CARD_SUMMARY[card.id] && <p className="card__summary">{tr(CARD_SUMMARY[card.id])}</p>}
        {(blockedReason || requirements.length > 0) && (
          <p className={`card__note ${blockedReason ? 'card__note--blocked' : ''}`}>
            {blockedReason ? tr(blockedReason) : requirements.map((r) => tr(r)).join(' · ')}
          </p>
        )}
      </div>
      <span className="card__slice card__slice--foot" aria-hidden />
      <span className="card__rarity" title={tr(RARITY_LABEL[card.rarity])}>
        {card.rarity === 'rare' ? '◆◆' : card.rarity === 'uncommon' ? '◆' : '◇'}
      </span>
    </article>
  );
}
