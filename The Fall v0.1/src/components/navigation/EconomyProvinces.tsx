import { useState } from 'react';
import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { EconomyBreakdown } from '../../types/economy';

const TAX_LABEL = { low: 'Low', normal: 'Normal', high: 'High' } as const;

/** Treasury warnings for the coming year (same rules as the treasury ledger). */
export function treasuryWarnings(state: GameState, e: EconomyBreakdown): string[] {
  const gold = state.kingdoms[state.playerKingdomId]!.resources.gold;
  const out: string[] = [];
  if (e.unpaidGold > 0) out.push(`The treasury will be ${e.unpaidGold} gold short. Soldiers will desert.`);
  if (e.foodShortfall > 0) out.push(`The granaries will run ${e.foodShortfall} food short. Famine follows.`);
  if (e.netGold < 0 && e.unpaidGold === 0) {
    const years = Math.floor(gold / -e.netGold);
    out.push(`At this rate the treasury is empty in about ${years} year${years === 1 ? '' : 's'}.`);
  }
  return out;
}

/** Painted landscape thumbnail shared with the Provinces screen: capital first, then a cycle. */
export function thumbFor(index: number, isCapital: boolean, capitalIndex: number): string {
  if (isCapital) return '/ui/prov-thumb-0.png';
  const ordinal = index - (capitalIndex >= 0 && capitalIndex < index ? 1 : 0);
  return `/ui/prov-thumb-${1 + (ordinal % 3)}.png`;
}

function StabBar({ value }: { value: number }) {
  const t = value < 35 ? 'bad' : value < 50 ? 'mid' : 'good';
  return (
    <span className={`ecop-stab ecop-stab--${t}`} aria-hidden>
      <i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  );
}

/** "Province indicators": per-province tax level, gold, food and stability, with the treasury warning. */
export function EconomyProvinces({ state, economy }: { state: GameState; economy: EconomyBreakdown }) {
  const [desc, setDesc] = useState<boolean | null>(null);
  const lines = economy.provinceLines.map((l) => ({ l, p: state.provinces[l.provinceId]! }));
  const capitalIndex = lines.findIndex((x) => x.p.isCapital);
  const rows = lines.map((x, i) => ({ ...x, thumb: thumbFor(i, x.p.isCapital, capitalIndex) }));
  if (desc !== null) rows.sort((a, b) => (desc ? -1 : 1) * tr(a.p.name).localeCompare(tr(b.p.name)));
  const warnings = treasuryWarnings(state, economy);

  return (
    <section className="ecop">
      <h3 className="ecop__title">
        <img src="/ui/eco-pt-castle.png" alt="" aria-hidden />
        {tr('Indicators by province')}
      </h3>
      <table className="ecop__table">
        <thead>
          <tr>
            <th className="ecop__th-prov">
              <button className="ecop__sort" onClick={() => setDesc((d) => (d === null ? false : !d))}>
                {tr('Province')}
                <span className={`ecop__caret ${desc === null ? '' : desc ? 'is-desc' : 'is-asc'}`} aria-hidden />
              </button>
            </th>
            <th>{tr('Tax Level')}</th>
            <th>
              <img className="ecop__thico" src="/ui/eco-pt-coins.png" alt="" aria-hidden />
              {tr('Gold')} / {tr('yr')}
            </th>
            <th>
              <img className="ecop__thico" src="/ui/eco-pt-wheat.png" alt="" aria-hidden />
              {tr('Food')} / {tr('yr')}
            </th>
            <th>{tr('Eats')}</th>
            <th>
              {tr('Stability')}
              <span className="ecop__info" title={tr('Low stability brings unrest; below 20 the province may rebel.')}>
                i
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ l, p, thumb }) => (
            <tr key={p.id}>
              <td>
                <span className="ecop__prov">
                  <img className="ecop__thumb" src={thumb} alt="" aria-hidden />
                  <span>
                    <b>
                      {p.isCapital && <img className="ecop__crown" src="/ui/eco-pt-crown.png" alt="" aria-hidden />}
                      {tr(p.name)}
                    </b>
                    {p.isCapital && <small>{tr('Capital')}</small>}
                  </span>
                </span>
              </td>
              <td>
                <span className="ecop__tax">{tr(TAX_LABEL[p.taxLevel])}</span>
              </td>
              <td>
                <span className="ecop__num">
                  <img src="/ui/eco-pt-coins.png" alt="" aria-hidden />
                  {l.gold.toFixed(1)}
                </span>
              </td>
              <td>
                <span className="ecop__num">
                  <img src="/ui/eco-pt-wheat.png" alt="" aria-hidden />
                  {l.food}
                </span>
              </td>
              <td>
                <span className="ecop__num">
                  <img src="/ui/eco-pt-person.png" alt="" aria-hidden />
                  {l.consumption}
                </span>
              </td>
              <td>
                <span className="ecop__stabcell">
                  <StabBar value={p.stability} />
                  <b>{p.stability}</b>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {warnings.map((w) => (
        <p key={w} className="ecop__warn">
          <span className="ecop__warn-ico" aria-hidden>
            !
          </span>
          {tr(w)}
        </p>
      ))}
    </section>
  );
}
