import type { Dispatch } from 'react';
import { tr } from '../../i18n/i18n';
import { RealmCrest } from '../common/RealmCrest';
import type { GameState } from '../../types/game';
import type { GameAction } from '../../engine/GameEngine';
import { DIPLOMATIC_ACTIONS, checkDiplomacy, type DiplomaticAction } from '../../engine/DiplomacyManager';
import { getRelation } from '../../engine/relations';
import { getKingdomList, getProvincesOwnedBy } from '../../engine/selectors';

const ACTIONS: { id: DiplomaticAction; icon: string }[] = [
  { id: 'send_gifts', icon: 'gift' },
  { id: 'propose_alliance', icon: 'alliance' },
  { id: 'demand_tribute', icon: 'tribute' },
  { id: 'threaten', icon: 'threaten' },
  { id: 'negotiate_peace', icon: 'peace' },
  { id: 'declare_war', icon: 'war' },
];
const STANCE = { war: 'At war', peace: 'At peace', truce: 'Truce', alliance: 'Allied' } as const;

/**
 * Diplomacy section (user's reference design): framed header with live title, then one card per rival court
 * with crest, real opinion / province count / army comparison, the stance pill and the six real diplomatic actions.
 */
export function DiplomacyView({ state, dispatch, onClose }: { state: GameState; dispatch: Dispatch<GameAction>; onClose: () => void }) {
  const player = state.kingdoms[state.playerKingdomId]!;
  const rivals = getKingdomList(state).filter((k) => !k.isPlayer);
  const recent = state.chronicle.filter((c) => c.kind === 'diplomacy' && c.year === state.year).slice(-3).reverse();

  return (
    <div className="dipv">
      <header className="diph">
        <h2 className="diph__title">{tr('Diplomacy')}</h2>
        <p className="diph__sub">{tr('Relations, alliances, peace and war')}</p>
        <button className="diph__close" onClick={onClose} aria-label={tr('Close')} title={tr('Close')}>
          ×
        </button>
      </header>

      <div className="dipv__list">
        {rivals.map((k) => {
          const relation = getRelation(state, player.id, k.id);
          if (!relation) return null;
          const ratio = player.resources.military / Math.max(1, k.resources.military);
          const cmp = ratio >= 1.5 ? 'far stronger' : ratio >= 1.1 ? 'stronger' : ratio > 0.9 ? 'about equal' : 'weaker';
          const provinces = getProvincesOwnedBy(state, k.id).length;
          const stance = k.isEliminated ? 'fallen' : relation.stance;
          return (
            <section key={k.id} className={`dipc ${k.isEliminated ? 'dipc--fallen' : ''}`}>
              <RealmCrest kingdom={k} className="dipc__crest" decorative />
              <div className="dipc__body">
                <h3 className="dipc__name">{tr(k.name)}</h3>
                <p className="dipc__info">
                  <img src="/ui/dip-ico-relation.png" alt="" aria-hidden />
                  <span>
                    {tr('Opinion of you:')} {relation.opinion > 0 ? '+' : ''}
                    {relation.opinion}
                  </span>
                  <i aria-hidden>|</i>
                  <span>
                    {provinces} {tr('provinces')}
                  </span>
                  <i aria-hidden>|</i>
                  <span>
                    {tr('Your army is')} {tr(cmp)}
                  </span>
                  {relation.stance === 'war' && relation.warSince !== null && (
                    <>
                      <i aria-hidden>|</i>
                      <span>{tr(`at war since ${relation.warSince}`)}</span>
                    </>
                  )}
                </p>
                {!k.isEliminated && (
                  <div className="dipc__actions">
                    {ACTIONS.map(({ id, icon }) => {
                      const check = checkDiplomacy(state, k.id, id);
                      return (
                        <button
                          key={id}
                          className={`dipc__btn ${id === 'declare_war' ? 'dipc__btn--war' : ''}`}
                          disabled={!check.ok}
                          title={tr(check.ok ? DIPLOMATIC_ACTIONS[id].description : check.reason)}
                          onClick={() => dispatch({ type: 'DIPLOMACY', kingdomId: k.id, action: id })}
                        >
                          <img src={`/ui/dip-ico-${icon}.png`} alt="" aria-hidden />
                          {tr(DIPLOMATIC_ACTIONS[id].label)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <span className={`dipc__stance dipc__stance--${stance}`}>
                <img src="/ui/dip-laurel-l.png" alt="" aria-hidden />
                {tr(stance === 'fallen' ? 'Fallen' : STANCE[relation.stance])}
                {relation.stance === 'truce' && relation.truceUntil ? ` (${relation.truceUntil})` : ''}
                <img src="/ui/dip-laurel-r.png" alt="" aria-hidden />
              </span>
            </section>
          );
        })}
        {recent.length > 0 && (
          <div className="dipv__recent">
            {recent.map((c) => (
              <p key={c.id}>{tr(c.message)}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
