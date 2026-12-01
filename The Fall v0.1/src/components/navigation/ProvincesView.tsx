import { useState, type Dispatch } from 'react';
import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { Province, ProvinceId } from '../../types/province';
import type { ProvinceActionKind } from '../../types/economy';
import type { GameAction } from '../../engine/GameEngine';
import { getProvincesOwnedBy, isFrontier } from '../../engine/selectors';
import { checkProvinceAction, checkRecruit, recruitCost } from '../../engine/ProvinceManager';
import { checkAttack, defenderStrength } from '../../engine/CombatManager';
import { provinceFoodConsumption, provinceTaxYield } from '../../engine/EconomyManager';
import { PROVINCE_ACTIONS } from '../../data/economy/economyRules';
import { MILITARY } from '../../data/military/militaryRules';
import { PROVINCE_TYPES } from '../../data/provinces/provinceTypes';
import { PROVINCE_TRAITS } from '../../data/provinces/traits';
import { costLines } from '../cards/formatCard';
import { stabilityWord } from '../provinces/provinceUi';
import { ProvinceOps } from './ProvinceOps';
import type { StartTargeting } from './targeting';

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  selected: Province | undefined;
  onSelect: (id: ProvinceId | null) => void;
  onAttack: (id: ProvinceId) => void;
  startTargeting: StartTargeting;
  /** Closes the whole section panel. */
  onClosePanel: () => void;
}


const P = {
  hammer: <path d="M4 20l8-8M14.5 3.5l6 6-2 2-6-6zM10 8l6 6M3 7l4-4 4 4-4 4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  wheat: (
    <g fill="currentColor">
      <path d="M12 22V9" stroke="currentColor" strokeWidth="1.6" fill="none" />
      <path d="M12 9c-1.6-1-2.4-2.6-2.2-4.6 1.6.3 2.2 1.6 2.2 2.8 0-1.2.6-2.5 2.2-2.8.2 2-.6 3.6-2.2 4.6zM12 14c-2.2-.4-3.6-1.8-3.8-3.8 1.9 0 3.2.9 3.8 2.3.6-1.4 1.9-2.3 3.8-2.3-.2 2-1.6 3.4-3.8 3.8zM12 19c-2.2-.4-3.6-1.8-3.8-3.8 1.9 0 3.2.9 3.8 2.3.6-1.4 1.9-2.3 3.8-2.3-.2 2-1.6 3.4-3.8 3.8z" />
    </g>
  ),
  tower: <path d="M6 21V8l-2-2V3h3v2h2V3h3v2h2V3h3v3l-2 2v13zM10 21v-4a2 2 0 0 1 4 0v4" fill="currentColor" />,
  people: (
    <g fill="currentColor">
      <circle cx="12" cy="7" r="3.2" />
      <path d="M5.5 20c0-4 2.9-6.6 6.5-6.6s6.5 2.6 6.5 6.6z" />
      <circle cx="5" cy="9" r="2.3" />
      <path d="M.5 19c0-3 1.9-5 4.5-5 1 0 1.9.3 2.6.8-1.4 1.3-2.3 3-2.5 4.2z" />
      <circle cx="19" cy="9" r="2.3" />
      <path d="M23.5 19c0-3-1.9-5-4.5-5-1 0-1.9.3-2.6.8 1.4 1.3 2.3 3 2.5 4.2z" />
    </g>
  ),
  coins: (
    <g fill="currentColor" stroke="#2a1d0c" strokeWidth="0.7">
      <ellipse cx="12" cy="17" rx="7" ry="2.5" />
      <path d="M5 14.5V17c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-2.5" />
      <ellipse cx="12" cy="14.5" rx="7" ry="2.5" />
      <path d="M5 10v2.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V10" />
      <ellipse cx="12" cy="10" rx="7" ry="2.5" />
    </g>
  ),
  helmet: <path d="M4 14a8 8 0 0 1 16 0v6h-5v-5h-2v6h-2v-6H9v5H4zM12 6v8" fill="currentColor" stroke="#1d140c" strokeWidth="0.6" />,
  chart: <path d="M4 20V14M9 20V10M14 20V12M19 20V5M3 20h18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
  castle: <path d="M3 21V9h2.5v2h2V9H10v2h2V6.5h-1V4h1.2V2.8h1.6V4H15v2.5h-1V11h2V9h2.5v2h2V9H23v12h-8v-4a2 2 0 0 0-4 0v4z" fill="currentColor" />,
  shield: (
    <g>
      <path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 5.5v13.2c3-1.3 5-4 5-7.4V7.4z" fill="currentColor" />
    </g>
  ),
  crown: <path d="M3 17.5L4.6 7l4.4 4.4L12 5l3 6.4L19.4 7 21 17.5zM3 18.5h18v2.3H3z" fill="currentColor" />,
  swords: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M14.5 17.5L3.5 6.5V3.5h3l11 11M9.5 17.5l11-11V3.5h-3l-11 11" />
      <path d="M12.8 19.2l6.4-6.4M15.5 17.5l3.5 3.5M11.2 19.2l-6.4-6.4M8.5 17.5L5 21" />
    </g>
  ),
  chevron: <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  info: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" strokeLinecap="round" />
    </g>
  ),
  fleur: <path d="M12 2c-1.5 2.5-2 4.5-1 6.5C9 7 6.5 7 5 8.5c2 .2 3.5 1.2 4 3H7v1.6h3.2V20h3.6v-6.9H17v-1.6h-2c.5-1.8 2-2.8 4-3C17.5 7 15 7 13 8.5c1-2 .5-4-1-6.5z" fill="currentColor" />,
};
const I = ({ g, className = 'pv__icon' }: { g: JSX.Element; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}>
    {g}
  </svg>
);

/** 0–5 / 0–3 levels as diamonds. */
function Diamonds({ value, max }: { value: number; max: number }) {
  return (
    <span className="pv-dia" aria-label={`${value} / ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < value ? 'on' : ''} />
      ))}
    </span>
  );
}

function StabilityBar({ value }: { value: number }) {
  const tone = value < 35 ? 'bad' : value >= 50 ? 'good' : 'mid';
  return (
    <span className={`pv-bar pv-bar--${tone}`} aria-hidden>
      <i style={{ width: `${value}%` }} />
    </span>
  );
}

/** A small painted icon cut from the purchased mockup art. */
function Art({ n, className }: { n: string; className?: string }) {
  return <img className={className} src={`/ui/${n}.png`} alt="" aria-hidden />;
}

const ACT_TITLE: Record<ProvinceActionKind, string> = {
  develop_infrastructure: 'Develop Infrastructure',
  improve_food: 'Improve Food Production',
  build_defenses: 'Build Defenses',
  suppress_unrest: 'Suppress Unrest',
};

/** Painted landscape thumbnail (from the purchased mockup art), chosen by row. */
function PaintedThumb({ n }: { n: number }) {
  return <img className="pv-thumb pv-thumb--art" src={`/ui/prov-thumb-${n}.png`} alt="" aria-hidden />;
}

const costText = (c: Parameters<typeof costLines>[0]) => costLines(c).map((l) => tr(l.text)).join(' · ');

function ProvincePanel({
  state,
  p,
  dispatch,
  onClose,
  onAttack,
}: {
  state: GameState;
  p: Province;
  dispatch: Dispatch<GameAction>;
  onClose: () => void;
  onAttack: (id: ProvinceId) => void;
}) {
  const [amount, setAmount] = useState(p.recruitmentPotential);
  const owner = state.kingdoms[p.ownerId]!;
  const isOwn = p.ownerId === state.playerKingdomId;
  const claimed = !isOwn && p.historicalOwnerId === state.playerKingdomId;
  const siege = state.sieges.find((s) => s.provinceId === p.id);
  const occupiedUntil =
    p.conqueredYear !== null && state.year - p.conqueredYear < MILITARY.occupationYears ? p.conqueredYear + MILITARY.occupationYears - 1 : null;
  const tax = provinceTaxYield(p, state.year);
  const n = Math.max(1, Math.min(amount, p.recruitmentPotential));
  const recruit = checkRecruit(state, p.id, n);
  const military = state.kingdoms[state.playerKingdomId]!.resources.military;
  const attack = isOwn ? null : checkAttack(state, state.playerKingdomId, p.id, Math.max(1, military));


  return (
    <section className="pv-sel" style={{ ['--realm' as string]: owner.color }}>
      <img className="pv-sel__lion" src="/ui/prov-lion.png" alt="" aria-hidden />
      <p className="pv-sel__kicker">{tr('Selected province')}</p>
      <button className="pv-sel__close" onClick={onClose} aria-label={tr('Close')}>
        ×
      </button>
      <header className="pv-sel__head">
        <img className="pv-sel__crest" src="/ui/prov-crest.png" alt="" aria-hidden />
        <div>
          <h3 className="pv-sel__name">
            {p.isCapital && <I g={P.crown} className="pv-sel__crown" />}
            {p.name}
          </h3>
          <p className="pv-sel__meta">
            {tr(owner.name)} · {p.isCapital ? tr('Capital') : tr(PROVINCE_TYPES[p.type].label)}
          </p>
        </div>
      </header>


      {(
        <>
          <div className="pv-stab">
            <Art n="pp-crown" className="pv-stab__icon pv-art" />
            <span className="pv-stab__label">
              {tr('Stability')}
              <span title={tr('Low stability brings unrest; below 20 the province may rebel.')}>
                <I g={P.info} className="pv-info" />
              </span>
            </span>
            <span className="pv-stab__val">
              {p.stability} · {tr(stabilityWord(p.stability))}
            </span>
            <StabilityBar value={p.stability} />
          </div>
          <div className="pv-grid">
            <div className="pv-cell">
              <Art n="pp-coins" className="pv-cell__icon pv-art" />
              <span>
                <small>{tr('Income')}</small>
                <b>
                  {tax.toFixed(1)} {tr('gold/yr')}
                </b>
              </span>
            </div>
            <div className="pv-cell">
              <Art n="pp-wheat" className="pv-cell__icon pv-art" />
              <span>
                <small>{tr('Production')}</small>
                <b>
                  {p.foodProduction} / {provinceFoodConsumption(p)} {tr('food')}
                </b>
              </span>
            </div>
            <div className="pv-cell">
              <Art n="pp-helmet" className="pv-cell__icon pv-art" />
              <span>
                <small>{tr('Garrison')}</small>
                <b>{p.garrison}</b>
              </span>
            </div>
            <div className="pv-cell">
              <Art n="pp-chart" className="pv-cell__icon pv-art" />
              <span>
                <small>{tr('Development')}</small>
                <Diamonds value={p.development} max={5} />
              </span>
            </div>
            <div className="pv-cell">
              <Art n="pp-castle" className="pv-cell__icon pv-art" />
              <span>
                <small>{tr('Fortification')}</small>
                <Diamonds value={p.fortification} max={3} />
              </span>
            </div>
            <div className="pv-cell">
              <Art n="pp-shield" className="pv-cell__icon pv-art" />
              <span>
                <small>{tr('Defense strength')}</small>
                <b>{defenderStrength(state, p.id).toFixed(1)}</b>
              </span>
            </div>
          </div>
          <div className="pv-chips">
            {isFrontier(state, p.id) && (
              <span className="pv-chip">
                <Art n="chip-crown" className="pv-chip__art" />
                {tr('Frontier province')}
              </span>
            )}
            {claimed && (
              <span className="pv-chip pv-chip--claim">
                <Art n="chip-crown" className="pv-chip__art" />
                {tr('Ancestral claim')}
              </span>
            )}
            {siege && (
              <span className="pv-chip pv-chip--bad">
                <I g={P.swords} />
                {tr(`Under siege by ${state.kingdoms[siege.attackerId]?.shortName} (${siege.army} troops).`)}
              </span>
            )}
            {occupiedUntil !== null && (
              <span className="pv-chip pv-chip--warn">{tr(`Occupation: half taxes until ${occupiedUntil}`)}</span>
            )}
            {p.traits.map((t) => (
              <span key={t} className="pv-chip" title={tr(PROVINCE_TRAITS[t]?.description)}>
                <Art n={/river/i.test(t) ? 'chip-river' : 'chip-fleur'} className="pv-chip__art" />
                {tr(PROVINCE_TRAITS[t]?.name ?? t)}
              </span>
            ))}
          </div>
        </>
      )}

      {isOwn ? (
        <>
          {(
            <div className="pv-block">
              <h4 className="pv-h">{tr('Improvements · one per year')}</h4>
              <ul className="pv-acts">
                {(['develop_infrastructure', 'improve_food', 'build_defenses', 'suppress_unrest'] as ProvinceActionKind[]).map((kind) => {
                  const check = checkProvinceAction(state, p.id, kind);
                  const info = PROVINCE_ACTIONS[kind];
                  return (
                    <li key={kind}>
                      <button
                        className="pv-act"
                        disabled={!check.ok}
                        onClick={() => dispatch({ type: 'PROVINCE_ACTION', provinceId: p.id, action: kind })}
                      >
                        <Art n={`act-${kind}`} className="pv-act__icon pv-art" />
                        <span className="pv-act__text">
                          <b>{tr(ACT_TITLE[kind])}</b>
                          <small>{tr(check.ok ? info.description : check.reason)}</small>
                        </span>
                        <span className="pv-act__cost">{costText(check.cost)}</span>
                        <I g={P.chevron} className="pv-act__chev" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {(
            <div className="pv-block">
              <h4 className="pv-h">{tr('Raise troops · once per year')}</h4>
              <div className="pv-recruit">
                <div className="pv-step" aria-label={tr('Recruits')}>
                  <button onClick={() => setAmount(Math.max(1, n - 1))} aria-label={tr('Fewer')}>
                    −
                  </button>
                  <span>{n}</span>
                  <button onClick={() => setAmount(Math.min(p.recruitmentPotential, n + 1))} aria-label={tr('More')}>
                    +
                  </button>
                </div>
                <button
                  className="pv-recruit__go"
                  disabled={!recruit.ok}
                  title={tr(recruit.ok ? `+${n} military, −${n * MILITARY.recruitStabilityPerStrength} province stability (conscription).` : recruit.reason)}
                  onClick={() => dispatch({ type: 'RECRUIT', provinceId: p.id, amount: n })}
                >
                  <Art n="act-recruit" className="pv-recruit__art" />
                  {tr('Recruit Soldiers')}
                  <span>{costText(recruitCost(n))}</span>
                </button>
              </div>
              {!recruit.ok && <p className="pv-note">{tr(recruit.reason)}</p>}
            </div>
          )}
        </>
      ) : (
        <div className="pv-block">
          <h4 className="pv-h">{tr('Actions')}</h4>
          <button className="pv-recruit__go" disabled={!attack?.ok} onClick={() => onAttack(p.id)}>
            <I g={P.swords} />
            {tr(attack?.ok && attack.startsSiege ? 'Lay siege' : 'Attack')}
          </button>
          <p className="pv-note">{tr(attack?.ok ? 'Borders your realm.' : attack && !attack.ok ? attack.reason : '')}</p>
        </div>
      )}
    </section>
  );
}

/** The Provinces section: quick operations and the realm's provinces (left), the chosen province (right). */
export function ProvincesView({ state, dispatch, selected, onSelect, onAttack, startTargeting, onClosePanel }: Props) {
  const own = getProvincesOwnedBy(state, state.playerKingdomId);
  const capitalId = state.kingdoms[state.playerKingdomId]?.capitalProvinceId;
  const shown = selected ?? (capitalId ? state.provinces[capitalId] : own[0]);

  return (
    <div className="pv">
      <div className="pv__left">
        <header className="pv-head">
          <h2 className="pv-head__title">
            <svg viewBox="0 0 24 24" aria-hidden className="pv-head__icon">
              <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
            {tr('Provinces')}
          </h2>
          <p className="pv-head__sub">{tr('Province management, taxation and development')}</p>
        </header>
        <div className="pv-ops">
          <ProvinceOps
            state={state}
            dispatch={dispatch}
            startTargeting={startTargeting}
            onAttack={onAttack}
            kinds={['develop_infrastructure', 'improve_food']}
            labels={{ develop_infrastructure: 'Develop Infrastructure', improve_food: 'Improve Food Production' }}
            descriptions={{ develop_infrastructure: '+1 development  +1 tax', improve_food: '+1 food per year' }}
          />
        </div>

        <h3 className="pv-title">
          <img className="pv-title__art" src="/ui/prov-castle-ico.png" alt="" aria-hidden />
          {tr('Your Provinces')} ({own.length})
        </h3>
        <div className="pv-tablewrap">
        <table className="pv-table">
          <thead>
            <tr>
              <th>{tr('Province')}</th>
              <th>{tr('Stability')}</th>
              <th>{tr('Development')}</th>
              <th>{tr('Production')}</th>
              <th>{tr('Taxes')}</th>
              <th>{tr('Garrison')}</th>
              <th aria-hidden />
            </tr>
          </thead>
          <tbody>
            {own.map((p, idx) => (
              <tr
                key={p.id}
                className={shown?.id === p.id ? 'on' : ''}
                onClick={() => onSelect(p.id)}
                tabIndex={0}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(p.id)}
              >
                <td>
                  <span className="pv-row__prov">
                    <PaintedThumb n={p.isCapital ? 0 : 1 + ((idx - (own.findIndex((o) => o.isCapital) >= 0 && own.findIndex((o) => o.isCapital) < idx ? 1 : 0)) % 3)} />
                    <span>
                      <b>{p.name}</b>
                      {p.isCapital && <small>{tr('Capital')}</small>}
                    </span>
                  </span>
                </td>
                <td>
                  <span className="pv-row__stab">
                    <b>{p.stability}</b>
                    <StabilityBar value={p.stability} />
                  </span>
                </td>
                <td>
                  <Diamonds value={Math.min(3, Math.ceil(p.development / 2))} max={3} />
                </td>
                <td>
                  <span className="pv-row__num">
                    <img className="pv-row__glyph" src="/ui/ico-wheat-2.png" alt="" aria-hidden />
                    {p.foodProduction} / {provinceFoodConsumption(p)}
                  </span>
                </td>
                <td>
                  <span className="pv-row__num">
                    <img className="pv-row__glyph" src="/ui/ico-coins.png" alt="" aria-hidden />
                    {provinceTaxYield(p, state.year).toFixed(1)}
                  </span>
                </td>
                <td>
                  <span className="pv-row__num">
                    <img className="pv-row__glyph pv-row__glyph--helm" src="/ui/ico-helmet.png" alt="" aria-hidden />
                    {p.garrison}
                  </span>
                </td>
                <td>
                  <I g={P.chevron} className="pv-row__chev" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <div className="pv-decorzone" aria-hidden />
      </div>

      {shown && (
        <ProvincePanel key={shown.id} state={state} p={shown} dispatch={dispatch} onClose={onClosePanel} onAttack={onAttack} />
      )}
    </div>
  );
}
