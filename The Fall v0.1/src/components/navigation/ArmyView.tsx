import { useState, type Dispatch } from 'react';
import { tr } from '../../i18n/i18n';
import { RealmCrest } from '../common/RealmCrest';
import type { GameState } from '../../types/game';
import type { ProvinceId } from '../../types/province';
import type { Tactic } from '../../types/military';
import type { EconomyBreakdown } from '../../types/economy';
import type { GameAction } from '../../engine/GameEngine';
import { attackableProvinces, estimateBattle } from '../../engine/CombatManager';
import { getRelation } from '../../engine/relations';
import { getProvincesOwnedBy } from '../../engine/selectors';
import { TACTICS } from '../../data/military/militaryRules';
import { buildProvinceOp, OP_INFO, type OpKind } from './ProvinceOps';
import type { StartTargeting } from './targeting';

interface Props {
  state: GameState;
  economy: EconomyBreakdown;
  dispatch: Dispatch<GameAction>;
  onAttack: (id: ProvinceId) => void;
  onBattle: () => void;
  startTargeting: StartTargeting;
  onClose: () => void;
}

const ACTIONS: { kind: OpKind; title: string; desc: string; button: string }[] = [
  { kind: 'recruit', title: 'Recruit Soldiers', desc: 'Raise soldiers from your provinces.', button: 'Recruit' },
  { kind: 'attack', title: 'Launch Attack', desc: 'Choose a target province and start the attack.', button: 'Attack' },
  { kind: 'build_defenses', title: 'Build Defenses', desc: 'Pick a province and strengthen its defenses.', button: 'Build' },
];

const ASSAULT_TACTICS: Tactic[] = ['aggressive', 'balanced', 'defensive'];
const pct = (v: number) => `${Math.round(v)}%`;
const chanceTone = (c: number) => (c >= 0.7 ? 'good' : c <= 0.3 ? 'bad' : 'mid');

/** The Army section, laid out like the purchased reference; every number and button is real game data. */
export function ArmyView({ state, economy, dispatch, onAttack, onBattle, startTargeting, onClose }: Props) {
  const me = state.kingdoms[state.playerKingdomId]!;
  const own = getProvincesOwnedBy(state, me.id);
  const garrisons = own.reduce((s, p) => s + p.garrison, 0);
  const army = Math.max(1, me.resources.military);
  const ongoing = state.status === 'ongoing';
  const [assaultTactic, setAssaultTactic] = useState<Tactic>('aggressive');

  const targets = attackableProvinces(state, me.id).map((p) => {
    const owner = state.kingdoms[p.ownerId]!;
    const stance = getRelation(state, me.id, owner.id)?.stance;
    const est = estimateBattle(state, me.id, p.id, army);
    const besieged = state.sieges.some((s) => s.provinceId === p.id);
    return { p, owner, stance, est, besieged };
  });
  const hostile = targets.filter((t) => t.stance !== 'alliance' && t.stance !== 'truce');
  const power = hostile.length ? hostile.reduce((s, t) => s + t.est.chance, 0) / hostile.length : null;

  const avgStability = own.length ? own.reduce((s, p) => s + p.stability, 0) / own.length : 0;
  const avgFort = own.length ? own.reduce((s, p) => s + p.fortification, 0) / own.length : 0;
  const status = [
    { icon: 'swords', label: 'Province order', v: avgStability, tip: 'Average stability of your provinces.' },
    { icon: 'shield', label: 'Fortifications', v: (avgFort / 3) * 100, tip: 'Average wall level of your provinces (out of 3).' },
    { icon: 'flag', label: 'Legitimacy', v: me.resources.legitimacy, tip: 'Acceptance of the ruler.' },
    { icon: 'wreath', label: 'Stability', v: me.resources.stability, tip: 'Internal order of the realm.' },
  ];

  const mySieges = state.sieges.filter((s) => s.attackerId === me.id);
  const enemySieges = state.sieges.filter((s) => state.provinces[s.provinceId]?.ownerId === me.id);

  return (
    <div className="armv">
      <section className="armv__top">
        <h2 className="armv__title">{tr('Military')}</h2>
        <p className="armv__sub">{tr('Recruitment, attack, defense and sieges')}</p>
        <button className="armv__close" onClick={onClose} aria-label={tr('Close')} title={tr('Close')}>
          ×
        </button>

        <span className="armv__slabel armv__s1">{tr('Field Army')}</span>
        <b className="armv__sval armv__s1">{me.resources.military}</b>
        <span className="armv__slabel armv__s2">{tr('Garrisons')}</span>
        <b className="armv__sval armv__s2">{garrisons}</b>
        <span className="armv__slabel armv__s3">{tr('Yearly Wages')}</span>
        <b className="armv__sval armv__s3">
          {economy.armyUpkeep + economy.garrisonUpkeep} {tr('gold')}, {economy.foodArmy} {tr('food')}
        </b>
        <span className="armv__slabel armv__s4">{tr('Overall Combat Power')}</span>
        <b
          className={`armv__sval armv__s4 armv__power armv__power--${power === null ? 'mid' : chanceTone(power)}`}
          title={tr('Average win chance with your whole field army against the hostile provinces in reach.')}
        >
          {power === null ? '—' : pct(power * 100)}
        </b>

        {ACTIONS.map((a, i) => {
          const op = buildProvinceOp(state, dispatch, onAttack, a.kind);
          const n = op.validIds.length;
          return (
            <div key={a.kind} className={`armv__act armv__act--${i + 1}`}>
              <b className="armv__act-title">{tr(a.title)}</b>
              <span className="armv__act-desc">{tr(a.desc)}</span>
              <button
                className="armv__act-btn"
                disabled={!ongoing || n === 0}
                title={n === 0 ? tr('No valid provinces') : tr(`${n} valid provinces`)}
                onClick={() => startTargeting({ label: OP_INFO[a.kind].label, ...op })}
              >
                {tr(a.button)}
              </button>
            </div>
          );
        })}
      </section>

      <h3 className="armv__h">
        <i aria-hidden />
        {tr('Army Status')}
        <i aria-hidden />
      </h3>
      <section className="armv__status">
        {status.map((s) => (
          <div key={s.label} className="armv__stat" title={tr(s.tip)}>
            <img src={`/ui/army-st-${s.icon}.png`} alt="" aria-hidden />
            <span className="armv__stat-label">{tr(s.label)}</span>
            <span className="armv__bar" aria-hidden>
              <i style={{ width: `${Math.max(0, Math.min(100, s.v))}%` }} />
            </span>
            <b className="armv__stat-v">{pct(s.v)}</b>
          </div>
        ))}
      </section>

      {(mySieges.length > 0 || enemySieges.length > 0) && (
        <>
          <h3 className="armv__h">
            <i aria-hidden />
            {tr('Sieges')}
            <i aria-hidden />
          </h3>
          <section className="armv__table">
            {enemySieges.map((s) => (
              <p key={s.id} className="armv__alert">
                {state.kingdoms[s.attackerId]!.shortName} {tr('besieges')} {tr(state.provinces[s.provinceId]!.name)} {tr('with')} {s.army}{' '}
                {tr('troops (year')} {s.progress + 1}).
              </p>
            ))}
            {mySieges.length > 0 && (
              <div className="armv__tactics" role="radiogroup" aria-label={tr('Assault tactic')}>
                {ASSAULT_TACTICS.map((t) => (
                  <button
                    key={t}
                    role="radio"
                    aria-checked={assaultTactic === t}
                    className={assaultTactic === t ? 'on' : ''}
                    onClick={() => setAssaultTactic(t)}
                  >
                    {tr(TACTICS[t].label)}
                  </button>
                ))}
              </div>
            )}
            {mySieges.map((s) => {
              const p = state.provinces[s.provinceId]!;
              const walls = Math.max(0, p.fortification - s.progress);
              const est = estimateBattle(state, me.id, p.id, s.army, assaultTactic, walls, s.bonus);
              return (
                <div key={s.id} className="armv__row">
                  <span />
                  <b className="armv__name">{tr(p.name)}</b>
                  <span className="armv__realm">
                    {s.army} {tr('troops · year')} {s.progress}
                  </span>
                  <span />
                  <span className="armv__walls" aria-label={`${walls}/${p.fortification}`}>
                    {[0, 1, 2].map((k) => (
                      <i key={k} className={k < walls ? 'on' : ''} />
                    ))}
                  </span>
                  <b className={`armv__chance armv__chance--${chanceTone(est.chance)}`}>{pct(est.chance * 100)}</b>
                  <span className="armv__btns">
                    <button className="armv__go" disabled={!ongoing} onClick={() => dispatch({ type: 'LIFT_SIEGE', siegeId: s.id })}>
                      {tr('Lift')}
                    </button>
                    <button
                      className="armv__go"
                      disabled={!ongoing}
                      onClick={() => {
                        dispatch({ type: 'ASSAULT_SIEGE', siegeId: s.id, tactic: assaultTactic });
                        onBattle();
                      }}
                    >
                      {tr('Assault')}
                    </button>
                  </span>
                </div>
              );
            })}
          </section>
        </>
      )}

      <h3 className="armv__h">
        <i aria-hidden />
        {tr('Available Targets')}
        <i aria-hidden />
      </h3>
      <section className="armv__table">
        <div className="armv__row armv__row--head">
          <span />
          <span>{tr('Province')}</span>
          <span>{tr('Realm')}</span>
          <span>{tr('Garrison')}</span>
          <span>{tr('Walls')}</span>
          <span>{tr('Win Chance')}</span>
          <span />
        </div>
        {targets.length === 0 && <p className="armv__empty">{tr('No provinces within reach.')}</p>}
        {targets.map(({ p, owner, stance, est, besieged }) => {
          const blocked = besieged || me.resources.military < 1 || stance === 'alliance' || stance === 'truce';
          const label = besieged ? 'Besieged' : stance === 'alliance' ? 'Allied' : stance === 'truce' ? 'Truce' : 'Prepare attack';
          return (
            <div key={p.id} className="armv__row">
              <RealmCrest kingdom={owner} className="armv__crest" decorative />
              <b className="armv__name">{tr(p.name)}</b>
              <span className="armv__realm">{tr(owner.shortName)}</span>
              <span className="armv__garrison">
                <img src="/ui/army-tower.png" alt="" aria-hidden />
                {p.garrison}
              </span>
              <span
                className="armv__walls"
                aria-label={`${p.fortification}/3`}
                title={tr(p.fortification >= 2 ? 'Requires a siege' : 'Can be stormed')}
              >
                {[0, 1, 2].map((k) => (
                  <i key={k} className={k < p.fortification ? 'on' : ''} />
                ))}
              </span>
              <b className={`armv__chance armv__chance--${chanceTone(est.chance)}`} title={tr('Odds with your whole army')}>
                {pct(est.chance * 100)}
              </b>
              <button className="armv__go" disabled={blocked || !ongoing} onClick={() => onAttack(p.id)}>
                <img src="/ui/army-btn-swords.png" alt="" aria-hidden />
                {tr(label)}
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
