import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import { eventText, getEventDefinition } from '../../engine/EventManager';

const SEVERITY_LABEL = { crisis: 'Crisis', warning: 'Warning', opportunity: 'Opportunity' } as const;

/** First sentence becomes the entry title, the rest its italic note (as in the user's reference). */
function split(text: string): [string, string] {
  const i = text.search(/[.!?](\s|$)/);
  if (i < 0 || i >= text.length - 1) return [text, ''];
  return [text.slice(0, i + 1), text.slice(i + 1).trim()];
}

/**
 * Events section (user's reference design): framed header, a strip with the active-crisis summary and the
 * chronicle caption, then a timeline. Active crises and brewing consequences come first, then the chronicle.
 */
export function EventsView({ state, onClose }: { state: GameState; onClose: () => void }) {
  const active = state.activeEvents;
  const brewing = state.delayedEffects;
  const history = [...state.chronicle].reverse().slice(0, 30);
  const names = [
    ...Object.values(state.provinces).map((p) => tr(p.name)),
    ...Object.values(state.kingdoms).flatMap((k) => [tr(k.name), k.name.split(' ')[0]!]),
  ];
  const badgeFor = (kind: string, text: string) =>
    kind === 'battle' || kind === 'diplomacy' || names.some((n) => n && text.includes(n)) ? 'realm' : 'crown';

  const crisisLine =
    active.length === 0
      ? tr('The realm is quiet. For now.')
      : active.map((e) => tr(getEventDefinition(e.definitionId).name)).join(', ');

  return (
    <div className="evv">
      <header className="evh">
        <h2 className="evh__title">{tr('Events')}</h2>
        <p className="evh__sub">{tr('Crises, decisions and the chronicle')}</p>
        <button className="evh__close" onClick={onClose} aria-label={tr('Close')} title={tr('Close')}>
          ×
        </button>
      </header>

      <div className="evs">
        <div className="evs__half">
          <img src="/ui/ev-ico-crisis.png" alt="" aria-hidden />
          <div>
            <h3>{tr('Active crises')}</h3>
            <p>{crisisLine}</p>
          </div>
        </div>
        <div className="evs__half">
          <img src="/ui/ev-ico-chronicle.png" alt="" aria-hidden />
          <div>
            <h3>{tr('Chronicle')}</h3>
            <p>{tr('The important events of your realm.')}</p>
          </div>
        </div>
      </div>

      <ol className="evt">
        {active.map((e) => {
          const def = getEventDefinition(e.definitionId);
          return (
            <li key={e.instanceId} className={`evt__row evt__row--${def.severity}`}>
              <span className="evt__year">{state.year}</span>
              <div className="evt__card">
                <img className="evt__badge" src="/ui/ev-badge-crown.png" alt="" aria-hidden />
                <div>
                  <b>
                    <span className={`evt__sev evt__sev--${def.severity}`}>{tr(SEVERITY_LABEL[def.severity])}</span>
                    {tr(def.name)}
                  </b>
                  <em>{eventText(state, e, tr(def.description))}</em>
                </div>
              </div>
            </li>
          );
        })}
        {brewing.map((d) => (
          <li key={d.id} className="evt__row evt__row--warning">
            <span className="evt__year">{d.triggerYear}</span>
            <div className="evt__card">
              <img className="evt__badge" src="/ui/ev-badge-crown.png" alt="" aria-hidden />
              <div>
                <b>
                  <span className="evt__sev evt__sev--warning">{tr('Brewing consequences')}</span>
                  {tr(getEventDefinition(d.sourceId).name)}
                </b>
                <em>{tr(d.description)}</em>
              </div>
            </div>
          </li>
        ))}
        {history.map((c) => {
          const text = tr(c.message);
          const [title, note] = split(text);
          return (
            <li key={c.id} className={`evt__row evt__row--${c.kind}`}>
              <span className="evt__year">{c.year}</span>
              <div className="evt__card">
                <img className="evt__badge" src={`/ui/ev-badge-${badgeFor(c.kind, text)}.png`} alt="" aria-hidden />
                <div>
                  <b>{title}</b>
                  {note && <em>{note}</em>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
