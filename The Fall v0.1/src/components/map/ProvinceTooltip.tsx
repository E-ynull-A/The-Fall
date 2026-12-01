import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { ProvinceId } from '../../types/province';
import { PROVINCE_TYPES } from '../../data/provinces/provinceTypes';
import { provinceTaxYield } from '../../engine/EconomyManager';
import { stabilityWord } from '../provinces/provinceUi';
import { TypeIcon } from './TypeIcon';
import { PROVINCE_FLAVOR, type RawMaterial } from '../../data/provinces/provinceFlavor';

const MATERIAL_LABEL: Record<RawMaterial, string> = { grain: 'Grain', wood: 'Timber', stone: 'Stone' };

/* Coloured raw-material tiles. */
const Material: Record<RawMaterial, JSX.Element> = {
  grain: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M6 21C9.5 15.5 13 11 18.5 4.5" fill="none" stroke="#c9963a" strokeWidth="1.4" strokeLinecap="round" />
      <g fill="#e6b54e" stroke="#8a5d1c" strokeWidth="0.4">
        <path d="M17.4 6c-.4-2 .4-3.4 2.2-4.2.4 2-.4 3.4-2.2 4.2z" />
        <path d="M15.3 8.4c-1.8-1-2.4-2.6-1.7-4.4 1.8 1 2.4 2.6 1.7 4.4zM16.1 9c1-1.8 2.6-2.4 4.4-1.7-1 1.8-2.6 2.4-4.4 1.7z" />
        <path d="M12.8 11.2c-1.8-1-2.4-2.6-1.7-4.4 1.8 1 2.4 2.6 1.7 4.4zM13.6 11.8c1-1.8 2.6-2.4 4.4-1.7-1 1.8-2.6 2.4-4.4 1.7z" />
        <path d="M10.3 14c-1.8-1-2.4-2.6-1.7-4.4 1.8 1 2.4 2.6 1.7 4.4zM11.1 14.6c1-1.8 2.6-2.4 4.4-1.7-1 1.8-2.6 2.4-4.4 1.7z" />
      </g>
    </svg>
  ),
  wood: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g stroke="#4a2c12" strokeWidth="0.6">
        <path d="M5 15.5l11-6 2.4 4.4-11 6z" fill="#a8672e" />
        <ellipse cx="17.2" cy="11.7" rx="2.5" ry="2.5" transform="rotate(-28 17.2 11.7)" fill="#e3b07a" />
        <path d="M2.5 10.5l11-6 2.4 4.4-11 6z" fill="#b8763a" />
        <ellipse cx="14.7" cy="6.7" rx="2.5" ry="2.5" transform="rotate(-28 14.7 6.7)" fill="#ecbd88" />
        <path d="M6 19.5l11-6 2 3.6-11 6z" fill="#9a5c27" />
        <ellipse cx="18" cy="15.3" rx="2.1" ry="2.1" transform="rotate(-28 18 15.3)" fill="#dca46c" />
      </g>
      <circle cx="14.7" cy="6.7" r="0.9" fill="none" stroke="#9a6a3a" strokeWidth="0.5" />
      <circle cx="17.2" cy="11.7" r="0.9" fill="none" stroke="#9a6a3a" strokeWidth="0.5" />
    </svg>
  ),
  stone: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g stroke="#2e2e30" strokeWidth="0.6" strokeLinejoin="round">
        <path d="M3 15l4-3h6l2 3-2 4H5z" fill="#9a9a9e" />
        <path d="M3 15l2 4h8l-8-1z" fill="#6e6e74" />
        <path d="M11 12l3-4h5l2.5 3.5-2 4.5H14z" fill="#b6b6ba" />
        <path d="M14 16l5.5 0 2-4.5-2 2z" fill="#7d7d82" />
        <path d="M8 12l2-4h4l-3 4z" fill="#c8c8cc" />
      </g>
    </svg>
  ),
};

interface Props {
  state: GameState;
  provinceId: ProvinceId;
  x: number;
  y: number;
  /** Show on the left of the pointer near the right edge. */
  flip: boolean;
  /** Show above the pointer near the bottom edge. */
  flipY?: boolean;
}

/* Small gold glyphs for the stat row. */
const Glyph = {
  stability: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 3v16M6 21h12M4 7h16M12 3.5l-1 1.5h2z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 7l-2.6 6h5.2zM20 7l-2.6 6h5.2z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M1.4 13a2.6 1.6 0 0 0 5.2 0zM17.4 13a2.6 1.6 0 0 0 5.2 0z" fill="currentColor" />
    </svg>
  ),
  gold: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g fill="currentColor" stroke="#2a1d0c" strokeWidth="0.8">
        <ellipse cx="9" cy="17.5" rx="6.5" ry="2.4" />
        <path d="M2.5 15v2.5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4V15" />
        <ellipse cx="9" cy="15" rx="6.5" ry="2.4" />
        <path d="M2.5 12.5V15c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4v-2.5" />
        <ellipse cx="9" cy="12.5" rx="6.5" ry="2.4" />
        <path d="M9.5 9.5v2.5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4V9.5" />
        <ellipse cx="16" cy="9.5" rx="6.5" ry="2.4" />
        <path d="M9.5 7v2.5c0 1.3 2.9 2.4 6.5 2.4s6.5-1.1 6.5-2.4V7" />
        <ellipse cx="16" cy="7" rx="6.5" ry="2.4" />
      </g>
    </svg>
  ),
  food: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M5 21C9 15 13 10 19 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <g fill="currentColor">
        <path d="M17.6 5.4c-.3-1.8.4-3.2 2-3.9.4 1.8-.4 3.2-2 3.9z" />
        <path d="M15.2 8c-1.6-.9-2.2-2.4-1.6-4 1.6.8 2.2 2.4 1.6 4zM16 8.6c.9-1.6 2.4-2.2 4-1.6-.8 1.6-2.4 2.2-4 1.6z" />
        <path d="M12.6 10.8c-1.6-.9-2.2-2.4-1.6-4 1.6.8 2.2 2.4 1.6 4zM13.4 11.4c.9-1.6 2.4-2.2 4-1.6-.8 1.6-2.4 2.2-4 1.6z" />
        <path d="M10 13.6c-1.6-.9-2.2-2.4-1.6-4 1.6.8 2.2 2.4 1.6 4zM10.8 14.2c.9-1.6 2.4-2.2 4-1.6-.8 1.6-2.4 2.2-4 1.6z" />
      </g>
    </svg>
  ),
  defense: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="#2b2418" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 8.5l1.1 2.4 2.4 1.1-2.4 1.1L12 15.5l-1.1-2.4L8.5 12l2.4-1.1z" fill="currentColor" />
    </svg>
  ),
  development: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M3 21V11l4-3v13M10 21V5l4-2.5 4 2.5v16M3 21h18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13 9h2M13 13h2M13 17h2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  population: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g fill="currentColor">
        <circle cx="12" cy="7" r="3.4" />
        <path d="M5.5 20.5c0-4.3 2.9-7 6.5-7s6.5 2.7 6.5 7z" />
        <circle cx="5" cy="9.2" r="2.5" />
        <path d="M0.5 19.5c0-3.2 2-5.3 4.6-5.3 1 0 1.9.3 2.6.8-1.4 1.4-2.3 3.1-2.5 4.5z" />
        <circle cx="19" cy="9.2" r="2.5" />
        <path d="M23.5 19.5c0-3.2-2-5.3-4.6-5.3-1 0-1.9.3-2.6.8 1.4 1.4 2.3 3.1 2.5 4.5z" />
      </g>
    </svg>
  ),
  area: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g fill="currentColor">
        <path d="M12 3l4.5 4.5L12 12 7.5 7.5z" />
        <path d="M6.5 8.5L11 13l-4.5 4.5L2 13z" />
        <path d="M17.5 8.5L22 13l-4.5 4.5L13 13z" />
        <path d="M12 14l4.5 4.5L12 23l-4.5-4.5z" opacity="0.85" />
      </g>
    </svg>
  ),
  recruits: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g fill="currentColor">
        <circle cx="12" cy="7" r="3.2" />
        <path d="M5.5 20c0-4 2.9-6.6 6.5-6.6s6.5 2.6 6.5 6.6z" />
        <circle cx="5" cy="9" r="2.3" opacity="0.8" />
        <path d="M.5 19c0-3 1.9-5 4.5-5 1 0 1.9.3 2.6.8-1.4 1.3-2.3 3-2.5 4.2z" opacity="0.8" />
        <circle cx="19" cy="9" r="2.3" opacity="0.8" />
        <path d="M23.5 19c0-3-1.9-5-4.5-5-1 0-1.9.3-2.6.8 1.4 1.3 2.3 3 2.5 4.2z" opacity="0.8" />
      </g>
    </svg>
  ),
};

/** Owner's banner with a castle, in the realm colour. */
function RealmBanner() {
  return (
    <svg className="ptip__banner" viewBox="0 0 40 52" aria-hidden>
      <path d="M2 2h36v36L20 50 2 38z" fill="var(--realm)" stroke="#c9a24a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M5 5h30v31.5L20 46.5 5 36.5z" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1" />
      <g fill="#f1e2bd">
        <path d="M11 32V20h2.6v2h2.2v-2h2.6v2h2.2v-2h2.6v2h2.2v-2H28v12z" />
        <path d="M17 19v-5h1.6v1.6h1.6V14h1.6v1.6h1.6V14H25v5z" transform="translate(-1.5 0)" />
      </g>
      <path d="M18 32v-4.5a2 2 0 0 1 4 0V32z" fill="var(--realm)" />
    </svg>
  );
}

/** A compact summary that follows the pointer over the atlas. */
export function ProvinceTooltip({ state, provinceId, x, y, flip, flipY = false }: Props) {
  const p = state.provinces[provinceId];
  if (!p) return null;
  const owner = state.kingdoms[p.ownerId]!;
  const isOwn = p.ownerId === state.playerKingdomId;
  const claimed = !isOwn && p.historicalOwnerId === state.playerKingdomId;
  const siege = state.sieges.some((s) => s.provinceId === p.id);
  const tax = provinceTaxYield(p, state.year);
  const flavor = PROVINCE_FLAVOR[p.id];

  return (
    <div
      className={`ptip ${flip ? 'ptip--flip' : ''} ${flipY ? 'ptip--up' : ''}`}
      style={{ left: x, top: y, ['--realm' as string]: owner.color }}
      role="tooltip"
    >
      <div className="ptip__frame">
        <div className="ptip__head">
          <RealmBanner />
          <span className="ptip__rule" aria-hidden />
          <div className="ptip__title">
            <div className="ptip__name">
              {p.isCapital && <span className="ptip__crown">♛</span>}
              {p.name}
            </div>
            <div className="ptip__realm">
              <span className="ptip__diamond" aria-hidden />
              {tr(owner.name)}
              {isOwn && <em> {tr('(you)')}</em>}
            </div>
          </div>
          <div className="ptip__side">
            <div className="ptip__type">
              <TypeIcon type={p.type} size={30} />
              <span>{tr(PROVINCE_TYPES[p.type].label)}</span>
            </div>
            {(claimed || siege) && (
              <div className="ptip__flags">
                {claimed && <span className="ptip__flag">{tr('Ancestral claim')}</span>}
                {siege && <span className="ptip__flag ptip__flag--danger">{tr('Under siege')}</span>}
              </div>
            )}
          </div>
        </div>

        <div className="ptip__stats">
          <div className="ptip__stat" title={`${tr('Stability')} · ${tr(stabilityWord(p.stability))}`}>
            {Glyph.stability}
            <span className={p.stability < 35 ? 'ptip__val ptip__val--bad' : 'ptip__val'}>{p.stability}</span>
          </div>
          <div className="ptip__stat" title={`${tr('Taxes')} (${tr('gold/yr')})`}>
            {Glyph.gold}
            <span className="ptip__val">{tax.toFixed(1)}</span>
          </div>
          <div className="ptip__stat" title={`${tr('Harvest')} (${tr('food')})`}>
            {Glyph.food}
            <span className="ptip__val">{p.foodProduction}</span>
          </div>
          <div className="ptip__stat" title={`${tr('Garrison')} / ${tr('Fortification')}`}>
            {Glyph.defense}
            <span className="ptip__val">
              {p.garrison} / {p.fortification}
            </span>
          </div>
        </div>

        <div className="ptip__foot">
          <div className="ptip__fact" title={tr('Population')}>
            {Glyph.population}
            <span className="ptip__val ptip__val--sm">{flavor ? flavor.population.toLocaleString('en-US') : '—'}</span>
          </div>
          <div className="ptip__fact" title={tr('Area')}>
            {Glyph.area}
            <span className="ptip__val ptip__val--sm">
              {flavor ? flavor.area.toLocaleString('en-US') : '—'} km²
            </span>
          </div>
          <span className="ptip__vrule" aria-hidden />
          <div className="ptip__mats">
            {flavor?.materials.map((m) => (
              <span key={m} className={`ptip__mat ${m === flavor.main ? 'ptip__mat--main' : ''}`} title={tr(MATERIAL_LABEL[m])}>
                {Material[m]}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
