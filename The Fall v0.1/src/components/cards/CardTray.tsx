import { tr } from '../../i18n/i18n';
import { useEffect, useState, type Dispatch } from 'react';
import type { GameState } from '../../types/game';
import type { ProvinceId } from '../../types/province';
import type { KingdomId } from '../../types/kingdom';
import type { GameAction } from '../../engine/GameEngine';
import { checkCardBasics, checkCardPlay, getCardDefinition } from '../../engine/CardManager';
import { getKingdomList } from '../../engine/selectors';
import { CARD_PLAYS_PER_YEAR } from '../../data/cards/cards';
import { CardView } from './CardView';
import { TARGET_LABEL } from './formatCard';
import { RealmCrest } from '../common/RealmCrest';

interface CardTrayProps {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  selectedProvinceId: ProvinceId | null;
  collapsed: boolean;
  onToggle: () => void;
}

/** The player's hand. Select a card, choose a target if needed, then issue the decree. */
export function CardTray({ state, dispatch, selectedProvinceId, collapsed, onToggle }: CardTrayProps) {
  const { hand, drawPile, discardPile, handSize } = state.deck;
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [targetKingdom, setTargetKingdom] = useState<KingdomId | null>(null);
  const empty = Math.max(0, handSize - hand.length);
  const playsLeft = Math.max(0, CARD_PLAYS_PER_YEAR - state.cardsPlayedThisYear);
  const redrawAvailable = state.cardRedrawYear !== state.year && state.status === 'ongoing';

  const active = hand.find((c) => c.instanceId === selectedCard);
  const activeDef = active ? getCardDefinition(active.definitionId) : null;
  const target = { provinceId: selectedProvinceId ?? undefined, kingdomId: targetKingdom ?? undefined };
  const check = active ? checkCardPlay(state, active.instanceId, target) : null;
  const activeBasicsOk = active ? checkCardBasics(state, active.instanceId).ok : true;
  const rivals = getKingdomList(state).filter((k) => !k.isPlayer && !k.isEliminated);

  const play = () => {
    if (!active || !check?.ok) return;
    dispatch({ type: 'PLAY_CARD', instanceId: active.instanceId, target });
    setSelectedCard(null);
    setTargetKingdom(null);
  };

  const open = !collapsed;
  // While the cards are being dealt they fly up past the pointer (which is still on the
  // Decrees button). Ignore the pointer until they land, or the card that happened to pass
  // under it would open already raised.
  const [dealing, setDealing] = useState(false);
  // The raised card is driven by real pointer movement, not CSS :hover: when the hand opens
  // under a still pointer, no card is raised until the player actually moves onto one.
  const [hot, setHot] = useState<number | null>(null);
  useEffect(() => {
    if (!open) {
      // A card left selected would reopen raised above the fan; closing the hand clears it.
      setSelectedCard(null);
      setTargetKingdom(null);
      setHot(null);
      return;
    }
    setDealing(true);
    const timer = window.setTimeout(() => setDealing(false), 480);
    return () => window.clearTimeout(timer);
  }, [open]);
  const n = hand.length;
  const mid = (n - 1) / 2;

  return (
    <section className={`hand ${open ? 'hand--open' : ''}`} aria-label={tr('Royal decrees (hand)')}>
      <button
        className="hand__toggle"
        aria-expanded={open}
        aria-controls="hand-fan"
        aria-label={`${tr('Decrees')} ${playsLeft}/${CARD_PLAYS_PER_YEAR}`}
        onClick={onToggle}
        title={`${tr(open ? 'Hide decrees' : 'Show decrees')} · ${tr('Deck')} ${drawPile.length} · ${tr('Discard')} ${discardPile.length}`}
      >
        {/* the button face is the bought artwork; only the count is live */}
        <span className={`hand__count ${playsLeft === 0 ? 'neg' : ''}`}>
          {playsLeft}/{CARD_PLAYS_PER_YEAR}
        </span>
      </button>

      {open && (
        <div className={`hand__fan ${dealing ? 'hand__fan--dealing' : ''}`} id="hand-fan">
          {hand.map((c, i) => {
            const def = getCardDefinition(c.definitionId);
            const basics = checkCardBasics(state, c.instanceId);
            const d = i - mid;
            return (
              <div
                key={c.instanceId}
                className={`hand__slot ${hot === i ? 'hand__slot--hot' : ''}`}
                onPointerMove={() => !dealing && hot !== i && setHot(i)}
                onPointerLeave={() => setHot((h) => (h === i ? null : h))}
                style={{
                  ['--x' as string]: `${d * 72}px`,
                  ['--y' as string]: `${d * d * 6}px`,
                  ['--r' as string]: `${d * 4}deg`,
                  zIndex: i + 1,
                }}
              >
                <CardView
                  card={def}
                  selected={c.instanceId === selectedCard}
                  playable={basics.ok}
                  blockedReason={basics.ok ? undefined : basics.reason}
                  onSelect={() => {
                    setSelectedCard(c.instanceId === selectedCard ? null : c.instanceId);
                    setTargetKingdom(null);
                  }}
                />
              </div>
            );
          })}
          {n === 0 && <p className="hand__empty">{tr('Empty slot')}</p>}
          <p className="hand__piles">
            {tr('Deck')} {drawPile.length} · {tr('Discard')} {discardPile.length}
            {empty > 0 && <> · {empty} {tr('Empty slot')}</>}
          </p>
        </div>
      )}

      {open && active && activeDef && (
        <div className="decree" role="region" aria-label={tr('Selected decree')}>
          <div className="decree__info">
            <strong className="decree__name">{tr(activeDef.name)}</strong>
            {activeDef.target !== 'none' && <span className="decree__target">{tr(TARGET_LABEL[activeDef.target])}</span>}
            {activeDef.target.endsWith('province') && (
              <span className="small muted">
                {tr(selectedProvinceId ? `Selected: ${state.provinces[selectedProvinceId]?.name}` : 'Click a province on the map.')}
              </span>
            )}
            {activeDef.target === 'kingdom' && (
              <span className="decree__kingdoms">
                {rivals.map((k) => (
                  <button
                    key={k.id}
                    className={`neighbor-chip ${targetKingdom === k.id ? 'neighbor-chip--active' : ''}`}
                    style={{ ['--realm' as string]: k.color }}
                    onClick={() => setTargetKingdom(k.id)}
                  >
                    <RealmCrest kingdom={k} className="neighbor-chip__crest" decorative />
                    {k.shortName}
                  </button>
                ))}
              </span>
            )}
            {/* card-level reasons (missing resources, requirements) are written on the card itself;
                only target hints for this play stay here */}
            {check && !check.ok && activeBasicsOk && <span className="decree__reason">{tr(check.reason)}</span>}
          </div>
          <div className="decree__actions">
            <button
              className="btn btn--ghost btn--small"
              disabled={!redrawAvailable}
              title={tr(redrawAvailable ? 'Discard this card and draw another (once per year)' : 'Already used this year')}
              onClick={() => {
                dispatch({ type: 'REDRAW_CARD', instanceId: active.instanceId });
                setSelectedCard(null);
              }}
            >
              {tr('Replace card')}
            </button>
            <button className="btn btn--primary btn--small" disabled={!check?.ok} onClick={play}>
              {tr('Issue decree')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
