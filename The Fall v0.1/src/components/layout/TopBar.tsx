import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import { RESOURCE_KEYS } from '../../engine/ResourceManager';
import { getPlayerKingdom } from '../../engine/selectors';
import { ResourceStat } from '../resources/ResourceStat';
import { computeEconomy } from '../../engine/EconomyManager';

const FLEUR_PATH =
  'M12 1.5c-1.3 2.1-2 3.8-2 5.5 0 1.7.8 3.1 2 4 1.2-.9 2-2.3 2-4 0-1.7-.7-3.4-2-5.5zM10.6 11.4C9.6 9.1 7.5 8 5.4 8.4 3.5 8.8 2.6 10.7 3.5 12.2c.6 1.1 2 1.3 2.8.5-.6-.2-1-.8-.8-1.5.3-.8 1.6-1.1 2.7-.6 1 .5 1.8 1.5 2.2 2.4zM13.4 11.4c1-2.3 3.1-3.4 5.2-3 1.9.4 2.8 2.3 1.9 3.8-.6 1.1-2 1.3-2.8.5.6-.2 1-.8.8-1.5-.3-.8-1.6-1.1-2.7-.6-1 .5-1.8 1.5-2.2 2.4zM7.8 13.2h8.4v1.7H7.8zM10.9 14.9h2.2l.6 4.3c.2 1.4 1 2.3 2.1 2.8H8.2c1.1-.5 1.9-1.4 2.1-2.8z';

function Fleur({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path d={FLEUR_PATH} fill="currentColor" />
    </svg>
  );
}

/** Heraldic banner hung from a bronze rod: crimson field, gold border, crown over a lion rampant. */
function HeraldicBanner() {
  const gold = '#e2c27a';
  const ink = '#6e4a18';
  return (
    <svg className="hdr-banner" viewBox="0 0 46 68" aria-hidden>
      <defs>
        <linearGradient id="hdr-rod" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0d58e" />
          <stop offset="0.5" stopColor="#b8893c" />
          <stop offset="1" stopColor="#6e4a1c" />
        </linearGradient>
        <linearGradient id="hdr-field" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8e2e2b" />
          <stop offset="0.55" stopColor="#6c2020" />
          <stop offset="1" stopColor="#4a1414" />
        </linearGradient>
      </defs>
      {/* banner */}
      <path d="M8 7h30v44L23 65 8 51z" fill="url(#hdr-field)" stroke="#d6b162" strokeWidth="1.6" />
      <path d="M10.4 9h25.2v41L23 62 10.4 50z" fill="none" stroke="#c9a24a" strokeWidth="0.5" opacity="0.8" />
      {/* rod with finials and rings */}
      <rect x="3" y="3" width="40" height="4" rx="2" fill="url(#hdr-rod)" stroke="#4a3010" strokeWidth="0.4" />
      <circle cx="2.6" cy="5" r="2.4" fill="url(#hdr-rod)" stroke="#4a3010" strokeWidth="0.4" />
      <circle cx="43.4" cy="5" r="2.4" fill="url(#hdr-rod)" stroke="#4a3010" strokeWidth="0.4" />
      <rect x="13" y="2.4" width="1.8" height="5.2" rx="0.6" fill="#8a6428" />
      <rect x="31.2" y="2.4" width="1.8" height="5.2" rx="0.6" fill="#8a6428" />
      {/* crown */}
      <g fill={gold} stroke={ink} strokeWidth="0.4">
        <path d="M16.5 19.5l-.8-5.2 3 2.4 2.1-3.6h4.4l2.1 3.6 3-2.4-.8 5.2z" />
        <rect x="16.3" y="19.6" width="13.4" height="1.8" rx="0.4" />
        <circle cx="23" cy="11.6" r="1.1" />
      </g>
      {/* lion rampant */}
      <g transform="translate(8.3 21.5) scale(0.9)">
        <path d="M20.5 26C27 25 28.5 18 25.5 13.5c-1.2-1.9.1-4.1 2.3-3.3" fill="none" stroke={gold} strokeWidth="2" strokeLinecap="round" />
        <path d="M15.5 27l-3 5.5 1.1 4.3-3.4.8" fill="none" stroke={gold} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19.2 27.5l3 4.9 3.6 1.8" fill="none" stroke={gold} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="16.6" cy="21.5" rx="4.6" ry="7.4" transform="rotate(-24 16.6 21.5)" fill={gold} stroke={ink} strokeWidth="0.5" />
        <path d="M14 16.5l-5.4-2.9-3-3.4" fill="none" stroke={gold} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14.6 19.8l-5.8-.2-3.4-2.2" fill="none" stroke={gold} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15.6 7.2l1.6 1.8.4-2.2 1.1 2.4 1-1.4.2 2.6 1.4-.6-.9 2.4 1.4.5-1.9 1.4 1 1.2-2.3.3.3 1.5-2-.9-.4 1.6-1.3-1.8-1.3 1.4-.4-2.1z" fill={gold} stroke={ink} strokeWidth="0.4" />
        <circle cx="13.4" cy="11.6" r="3.5" fill={gold} stroke={ink} strokeWidth="0.5" />
        <path d="M10.6 10.4l-3.4.6.4 1.6 1.8.2-1.6 1.1 3 .3z" fill={gold} stroke={ink} strokeWidth="0.4" />
      </g>
    </svg>
  );
}

/** Gold filigree for a header corner; mirrored with CSS for the bottom one. */
function CornerFiligree({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M3 38V3h35" />
        <path d="M6 30V6h24" opacity="0.6" />
        <path d="M6 18c4 0 6-3 6-6s-2-5-4.5-4.2C5.6 8.4 6 11 8 11" />
        <path d="M18 6c0 4-3 6-6 6" />
        <path d="M22 6c1.5 2.5 4 3 6 1.5" />
        <path d="M6 22c2.5 1.5 3 4 1.5 6" />
      </g>
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    </svg>
  );
}

/**
 * The royal header: identity (left), the five resources (centre) and the year (right).
 * Three flexible grid zones in normal flow, spanning the full layout width.
 */
export function TopBar({ state }: { state: GameState }) {
  const player = getPlayerKingdom(state);
  // Show last year's change only for the year it describes.
  const report = state.lastYearReport?.year === state.year ? state.lastYearReport : null;
  // Same yearly forecast the status panel shows (annual gold / food).
  const economy = computeEconomy(state, state.playerKingdomId);
  const forecast: Partial<Record<(typeof RESOURCE_KEYS)[number], number>> = { gold: economy.netGold, food: economy.netFood };

  return (
    <header className="topbar hdr">
      <CornerFiligree className="hdr-corner hdr-corner--top" />
      <CornerFiligree className="hdr-corner hdr-corner--bottom" />
      <div className="hdr__identity">
        <HeraldicBanner />
        <span className="hdr__divider" aria-hidden>
          <Fleur className="hdr__divider-fleur" />
        </span>
        <div className="hdr__titles">
          <span className="topbar__title">{tr('The Fall')}</span>
          <span className="hdr__realm">
            <span className="hdr__flourish" aria-hidden />
            <span className="hdr__realm-name">{tr(player.name)}</span>
            <span className="hdr__flourish hdr__flourish--r" aria-hidden />
          </span>
          <span className="hdr__rule" aria-hidden>
            <span className="hdr__rule-line" />
            <Fleur className="hdr__rule-fleur" />
            <span className="hdr__rule-line" />
          </span>
        </div>
      </div>

      <div className="hdr__resources">
        <div className="topbar__resources">
          {RESOURCE_KEYS.map((key) => (
            <ResourceStat key={key} resource={key} value={player.resources[key]} change={report?.resourceChange[key]} forecast={forecast[key]} />
          ))}
        </div>
      </div>

      <div className="hdr__chronicle">
        <span className="topbar__year-label">{tr('Anno Domini')}</span>
        <span className="topbar__year-value">{state.year}</span>
      </div>
    </header>
  );
}
