import { tr } from '../../i18n/i18n';
import type { EconomyBreakdown } from '../../types/economy';

const fmt = (v: number) => {
  const n = Math.round(v * 10) / 10;
  if (n === 0) return '0';
  return `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
};
const tone = (v: number) => (v < 0 ? 'neg' : v > 0 ? 'pos' : 'flat');

function Row({ icon, label, v, strong = false }: { icon: string; label: string; v: number; strong?: boolean }) {
  return (
    <li className={`ecob__row ${strong ? 'ecob__row--total' : ''}`}>
      <img className="ecob__ico" src={`/ui/eco-ico-${icon}.png`} alt="" aria-hidden />
      <span className="ecob__label">{tr(label)}</span>
      <b className={`ecob__v ecob__v--${tone(v)}`}>{fmt(v)}</b>
    </li>
  );
}

/** Left column of the Economy section: the yearly gold and food ledgers (real engine numbers). */
export function EconomyBalance({ economy: e }: { economy: EconomyBreakdown }) {
  return (
    <div className="ecob">
      <section className="ecob__card">
        <h3 className="ecob__title">
          <img src="/ui/eco-ico-chart.png" alt="" aria-hidden />
          {tr('Treasury Balance (yearly)')}
        </h3>
        <p className="ecob__group ecob__group--pos">
          <span>{tr('Revenues')}</span>
          <b>{fmt(e.taxIncome)}</b>
        </p>
        <ul className="ecob__list" style={{ flexGrow: 1 }}>
          <Row icon="coins" label="Provincial taxes" v={e.taxIncome} />
        </ul>
        <p className="ecob__group ecob__group--neg">
          <span>{tr('Expenses')}</span>
          <b>{fmt(-e.totalExpenses)}</b>
        </p>
        <ul className="ecob__list" style={{ flexGrow: 5 }}>
          <Row icon="swords" label="Army wages" v={-e.armyUpkeep} />
          <Row icon="tower" label="Garrisons" v={-e.garrisonUpkeep} />
          <Row icon="people" label="Administration" v={-e.administration} />
          <Row icon="castle" label="Castle upkeep" v={-e.castleMaintenance} />
          <Row icon="bag" label="Net gold" v={e.netGold} strong />
        </ul>

        <h3 className="ecob__title ecob__title--food">
          <img src="/ui/eco-ico-wheat-big.png" alt="" aria-hidden />
          {tr('Food Balance (yearly)')}
        </h3>
        <ul className="ecob__list" style={{ flexGrow: 4 }}>
          <Row icon="wheat" label="Harvest" v={e.foodProduced} />
          <Row icon="people2" label="The people" v={-e.foodPopulation} />
          <Row icon="swords2" label="The army" v={-e.foodArmy} />
          <Row icon="wheat2" label="Net food" v={e.netFood} strong />
        </ul>
      </section>
    </div>
  );
}
