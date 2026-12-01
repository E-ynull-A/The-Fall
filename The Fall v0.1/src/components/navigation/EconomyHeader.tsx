import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { EconomyBreakdown } from '../../types/economy';

interface Props {
  state: GameState;
  economy: EconomyBreakdown;
  onClose: () => void;
}

const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');
const tone = (v: number) => (v < 0 ? 'neg' : v > 0 ? 'pos' : 'flat');

/**
 * Header of the Economy section, built on the purchased painted banner (public/ui/eco-head.png).
 * The art carries the frames and icons; every text and number is live game data.
 */
export function EconomyHeader({ state, economy, onClose }: Props) {
  const r = state.kingdoms[state.playerKingdomId]!.resources;
  return (
    <header className="ecoh">
      <h2 className="ecoh__title">{tr('Economy')}</h2>
      <p className="ecoh__sub">{tr('Income, expenses, food and tax policy')}</p>

      <span className="ecoh__label ecoh__label--treasury">{tr('Treasury')}</span>
      <span className="ecoh__val ecoh__val--treasury">
        <b>{Math.round(r.gold)}</b> {tr('Gold')}
      </span>
      <span className="ecoh__label ecoh__label--granary">{tr('Granaries')}</span>
      <span className="ecoh__val ecoh__val--granary">
        <b>{Math.round(r.food)}</b> {tr('Food')}
      </span>

      <span className="ecoh__label ecoh__label--balance">{tr('Annual Balance')}</span>
      <span className={`ecoh__val ecoh__val--gold ecoh__val--${tone(economy.netGold)}`}>
        <b>{signed(economy.netGold)}</b> {tr('Gold')} / {tr('yr')}
      </span>
      <span className={`ecoh__val ecoh__val--food ecoh__val--${tone(economy.netFood)}`}>
        <b>{signed(economy.netFood)}</b> {tr('Food')} / {tr('yr')}
      </span>

      <button className="ecoh__close" onClick={onClose} aria-label={tr('Close')} title={tr('Close')}>
        ×
      </button>
    </header>
  );
}
