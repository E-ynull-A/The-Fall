import { useState, type Dispatch } from 'react';
import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { EconomyBreakdown, TaxLevel } from '../../types/economy';
import type { GameAction } from '../../engine/GameEngine';
import { thumbFor } from './EconomyProvinces';

const LEVELS: { id: TaxLevel; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'High' },
];

/** "Tax policy": one card per province with its yearly gold and the Low/Normal/High switch (real SET_TAX_LEVEL). */
export function EconomyTaxes({ state, economy, dispatch }: { state: GameState; economy: EconomyBreakdown; dispatch: Dispatch<GameAction> }) {
  const [menu, setMenu] = useState(false);
  const ongoing = state.status === 'ongoing';
  const lines = economy.provinceLines.map((l) => ({ l, p: state.provinces[l.provinceId]! }));
  const capitalIndex = lines.findIndex((x) => x.p.isCapital);
  const setAll = (level: TaxLevel) => {
    lines.forEach(({ p }) => p.taxLevel !== level && dispatch({ type: 'SET_TAX_LEVEL', provinceId: p.id, level }));
    setMenu(false);
  };

  return (
    <section className="ecot">
      <header className="ecot__head">
        <h3 className="ecot__title">
          <img src="/ui/eco-tx-scales.png" alt="" aria-hidden />
          {tr('Tax Policy')}
          <span
            className="ecop__info ecot__info"
            title={tr('High taxes: more gold, −4 stability there each year. Low taxes: less gold, +3 stability.')}
          >
            i
          </span>
        </h3>
        <div className="ecot__all">
          <button className="ecot__allbtn" disabled={!ongoing} onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
            <img src="/ui/eco-tx-apply.png" alt="" aria-hidden />
            {tr('Apply to all provinces')}
          </button>
          {menu && (
            <div className="ecot__menu" role="menu">
              {LEVELS.map((lv) => (
                <button key={lv.id} role="menuitem" onClick={() => setAll(lv.id)}>
                  {tr(lv.label)}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      <div className="ecot__grid">
        {lines.map(({ l, p }, i) => (
          <article key={p.id} className="ecot__card">
            <div className="ecot__top">
              <img
                className={`ecot__thumb ${p.isCapital ? 'ecot__thumb--capital' : ''}`}
                src={thumbFor(i, p.isCapital, capitalIndex)}
                alt=""
                aria-hidden
              />
              <b className="ecot__name">
                {p.isCapital && <img src="/ui/eco-pt-crown.png" alt="" aria-hidden />}
                {tr(p.name)}
              </b>
            </div>
            <p className="ecot__gold">
              <img src="/ui/eco-pt-coins.png" alt="" aria-hidden />
              {l.gold.toFixed(1)} {tr('gold/yr')}
            </p>
            <div className="ecot__seg" role="radiogroup" aria-label={`${tr('Tax level')}: ${tr(p.name)}`}>
              {LEVELS.map((lv) => (
                <button
                  key={lv.id}
                  role="radio"
                  aria-checked={p.taxLevel === lv.id}
                  className={p.taxLevel === lv.id ? 'on' : ''}
                  disabled={!ongoing}
                  onClick={() => dispatch({ type: 'SET_TAX_LEVEL', provinceId: p.id, level: lv.id })}
                >
                  {tr(lv.label)}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
