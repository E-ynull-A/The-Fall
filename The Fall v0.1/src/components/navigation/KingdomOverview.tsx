import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { EconomyBreakdown } from '../../types/economy';
import { getPlayerKingdom, getProvincesOwnedBy, getRawProvinceTotals } from '../../engine/selectors';
import { getAllObjectiveProgress } from '../../engine/ObjectiveManager';
import { getEventDefinition, eventText } from '../../engine/EventManager';
import { PROVINCE_FLAVOR } from '../../data/provinces/provinceFlavor';
import { PAINTED_MAP, PAINTED_PROVINCES, paintedPath } from '../../data/provinces/paintedMap';
import { kingdomModifiers } from '../sidebar/KingdomSection';
import type { NavSectionId } from './navConfig';

interface Props {
  state: GameState;
  economy: EconomyBreakdown;
  onOpen: (id: NavSectionId) => void;
  onShowMap: () => void;
  onOpenLedger: () => void;
  /** Sets the primary campaign objective (the old Objectives tab now lives in this card). */
  onSetObjective: (id: string) => void;
}

const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');

/* Small gold glyphs used across the dashboard. */
const G = {
  crown: <path d="M3 17.5L4.6 7l4.4 4.4L12 5l3 6.4L19.4 7 21 17.5zM3 18.5h18v2.3H3z" fill="currentColor" />,
  castle: (
    <path
      d="M3 21V9h2.5v2h2V9H10v2h2V6.5h-1V4h1.2V2.8h1.6V4H15v2.5h-1V11h2V9h2.5v2h2V9H23v12h-8v-4a2 2 0 0 0-4 0v4z"
      fill="currentColor"
    />
  ),
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />,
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
  tower: <path d="M6 21V8l-2-2V3h3v2h2V3h3v2h2V3h3v3l-2 2v13zM10 21v-4a2 2 0 0 1 4 0v4" fill="currentColor" />,
  coins: (
    <g fill="currentColor" stroke="#2a1d0c" strokeWidth="0.7">
      <ellipse cx="12" cy="17" rx="7" ry="2.5" />
      <path d="M5 14.5V17c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-2.5" />
      <ellipse cx="12" cy="14.5" rx="7" ry="2.5" />
      <path d="M5 10v2.5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V10" />
      <ellipse cx="12" cy="10" rx="7" ry="2.5" />
    </g>
  ),
  wheat: (
    <g fill="currentColor">
      <path d="M5 21C9 15 13 10 19 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M17.6 5.4c-.3-1.8.4-3.2 2-3.9.4 1.8-.4 3.2-2 3.9zM15.2 8c-1.6-.9-2.2-2.4-1.6-4 1.6.8 2.2 2.4 1.6 4zM16 8.6c.9-1.6 2.4-2.2 4-1.6-.8 1.6-2.4 2.2-4 1.6zM12.6 10.8c-1.6-.9-2.2-2.4-1.6-4 1.6.8 2.2 2.4 1.6 4zM13.4 11.4c.9-1.6 2.4-2.2 4-1.6-.8 1.6-2.4 2.2-4 1.6zM10 13.6c-1.6-.9-2.2-2.4-1.6-4 1.6.8 2.2 2.4 1.6 4zM10.8 14.2c.9-1.6 2.4-2.2 4-1.6-.8 1.6-2.4 2.2-4 1.6z" />
    </g>
  ),
  sword: <path d="M19 3l2 2-10 10-2-2zM8 14l2 2-3 3 1 1-1.5 1.5-3-3L5 17l1 1z" fill="currentColor" />,
  laurel: (
    <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M8 20C3 16 3 9 7 4M16 20c5-4 5-11 1-16" />
      <path d="M5.5 15.5l-2-.5M4.6 11.5l-2-1M5 7.5l-1.6-1.5M18.5 15.5l2-.5M19.4 11.5l2-1M19 7.5l1.6-1.5" />
    </g>
  ),
  scales: (
    <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v17M7 21h10M4 7h16" />
      <path d="M4 7l-2.5 6h5zM20 7l-2.5 6h5z" />
    </g>
  ),
  target: (
    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="11" cy="13" r="8" />
      <circle cx="11" cy="13" r="4" />
      <path d="M11 13l9-9M16 4h4v4" />
    </g>
  ),
  alert: (
    <g>
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path d="M12 6.5v7M12 16.5v.5" stroke="#1d140c" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  ),
  hourglass: <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />,
  scroll: <path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2zM6 4a2 2 0 0 0-2 2v2h2M10 9h6M10 13h6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />,
  chevron: <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  expand: <path d="M14 4h6v6M20 4l-8 8M10 20H4v-6M4 20l8-8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />,
  link: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  book: <path d="M2 5.5c3-1.2 6.5-1.2 9.2.6v13.4c-2.7-1.6-6.2-1.6-9.2-.6zM22 5.5c-3-1.2-6.5-1.2-9.2.6v13.4c2.7-1.6 6.2-1.6 9.2-.6z" fill="currentColor" />,
  arrow: <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
};
const Icon = ({ g, className = 'kov__icon' }: { g: JSX.Element; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}>
    {g}
  </svg>
);

/** 0..6 filled segments for a 0..max value. */
function Segments({ value, max, tone }: { value: number; max: number; tone: string }) {
  const filled = Math.max(0, Math.min(5, Math.round((value / max) * 5)));
  return (
    <span className={`kov-seg kov-seg--${tone}`} aria-label={`${value}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <i key={i} className={i < filled ? 'on' : ''} />
      ))}
    </span>
  );
}

function Trend({ delta }: { delta: number | undefined }) {
  if (delta === undefined || delta === 0) return null;
  const up = delta > 0;
  return (
    <svg viewBox="0 0 24 24" aria-label={up ? '↑' : '↓'} className={`kov-trend ${up ? 'kov-trend--up' : 'kov-trend--down'}`}>
      <path d={up ? 'M12 2l9 10h-5.5v10h-7V12H3z' : 'M12 22l9-10h-5.5V2h-7v10H3z'} fill="currentColor" stroke="rgba(0,0,0,.45)" strokeWidth="1" />
    </svg>
  );
}

function TrendChart({ state }: { state: GameState }) {
  const player = getPlayerKingdom(state);
  const pts = [...(state.history ?? [])];
  if (!pts.length || pts[pts.length - 1]!.year !== state.year) {
    const r = player.resources;
    pts.push({ year: state.year, gold: r.gold, food: r.food, legitimacy: r.legitimacy, stability: r.stability, military: r.military });
  }
  const series = [
    { key: 'gold' as const, label: 'Gold', color: '#e6c25a', icon: G.coins },
    { key: 'food' as const, label: 'Food', color: '#9bd06a', icon: G.wheat },
    { key: 'legitimacy' as const, label: 'Legitimacy', color: '#e0705a', icon: G.crown },
  ];
  const W = 420;
  const H = 110;
  const max = Math.max(10, ...pts.flatMap((p) => series.map((s) => p[s.key])));
  const x = (i: number) => (pts.length === 1 ? W / 2 : 14 + (i * (W - 28)) / (pts.length - 1));
  const y = (v: number) => H - 10 - (v / max) * (H - 22);
  return (
    <div className="kov-chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="kov-chart__plot" role="img" aria-label={tr('Kingdom trends')}>
        <path d={`M4 4V${H - 8}H${W - 4}`} fill="none" stroke="rgba(217,185,104,.35)" />
        {series.map((s) => (
          <g key={s.key}>
            {pts.length > 1 && (
              <polyline
                points={pts.map((p, i) => `${x(i)},${y(p[s.key])}`).join(' ')}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {pts.map((p, i) => (
              <circle key={i} cx={x(i)} cy={y(p[s.key])} r="3" fill={s.color} />
            ))}
          </g>
        ))}
      </svg>
      <ul className="kov-chart__legend">
        {series.map((s) => (
          <li key={s.key}>
            <span style={{ color: s.color }}>
              <Icon g={s.icon} />
            </span>
            {tr(s.label)}
          </li>
        ))}
      </ul>
      {pts.length < 2 && <p className="kov-chart__note">{tr('The chart fills in as the years pass.')}</p>}
    </div>
  );
}

function MiniMap({ state, onShowMap }: { state: GameState; onShowMap: () => void }) {
  const capital = state.kingdoms[state.playerKingdomId]?.capitalProvinceId;
  const cap = capital ? PAINTED_PROVINCES[capital]?.label : undefined;
  return (
    <button className="kov-minimap" onClick={onShowMap} title={tr('Show the map')}>
      <svg viewBox={`0 0 ${PAINTED_MAP.width} ${PAINTED_MAP.height}`} aria-hidden>
        <image href={PAINTED_MAP.src} width={PAINTED_MAP.width} height={PAINTED_MAP.height} opacity="0.85" />
        {Object.values(state.provinces).map((p) => {
          const shape = PAINTED_PROVINCES[p.id];
          if (!shape) return null;
          const own = p.ownerId === state.playerKingdomId;
          return (
            <path
              key={p.id}
              d={paintedPath(shape.points)}
              fill={own ? 'rgba(240,200,120,.28)' : 'rgba(20,12,6,.35)'}
              stroke={own ? '#f0c878' : 'rgba(0,0,0,.4)'}
              strokeWidth={own ? 5 : 2}
            />
          );
        })}
        {cap && (
          <path
            transform={`translate(${cap[0]} ${cap[1] - 40}) scale(3)`}
            d="M0-12l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L0 6.1l-7.4 4.2 1.8-8.2-6.2-5.6 8.3-.9z"
            fill="#f6dc8e"
            stroke="#3a2410"
            strokeWidth="1"
          />
        )}
      </svg>
    </button>
  );
}

/** The Kingdom section: a full overview dashboard built from game state. */
export function KingdomOverview({ state, economy, onOpen, onShowMap, onOpenLedger, onSetObjective }: Props) {
  const player = getPlayerKingdom(state);
  const totals = getRawProvinceTotals(state, player.id);
  const owned = getProvincesOwnedBy(state, player.id);
  const capital = state.provinces[player.capitalProvinceId];
  const population = owned.reduce((s, p) => s + (PROVINCE_FLAVOR[p.id]?.population ?? 0), 0);
  const change = state.lastYearReport?.year === state.year ? state.lastYearReport.resourceChange : undefined;
  const r = player.resources;
  const me = player.id;
  const rel = state.relations.filter((x) => x.kingdomA === me || x.kingdomB === me);
  const diplomacy = rel.length ? Math.round(rel.reduce((s, x) => s + x.opinion, 0) / rel.length) : 0;
  const wars = rel.filter((x) => x.stance === 'war').length;
  const objectives = getAllObjectiveProgress(state);
  const primary = objectives.find((o) => o.definition.id === state.primaryObjectiveId) ?? objectives[0];
  const others = objectives.filter((o) => o.definition.id !== primary?.definition.id);
  const pctOf = (c: number, t: number) => (t ? Math.min(100, Math.round((c / t) * 100)) : 0);
  const modifiers = kingdomModifiers(state, economy);
  const upcoming = [...state.delayedEffects].sort((a, b) => a.triggerYear - b.triggerYear).slice(0, 3);

  const stats = [
    { label: 'Economy', art: 'economy', g: G.coins, value: r.gold, max: 40, tone: 'gold', delta: economy.netGold },
    { label: 'Military', art: 'military', g: G.sword, value: r.military, max: 40, tone: 'red', delta: change?.military },
    { label: 'Legitimacy', art: 'legitimacy', g: G.crown, value: r.legitimacy, max: 100, tone: 'green', delta: change?.legitimacy },
    { label: 'Public order', art: 'order', g: G.people, value: r.stability, max: 100, tone: 'amber', delta: change?.stability },
    { label: 'Diplomacy', art: 'diplomacy', g: G.scales, value: diplomacy + 100, max: 200, tone: 'blue', delta: wars > 0 ? -1 : 0 },
  ];


  return (
    <div className="kov">
      <div className="kov__main">
        <div className="kov__row kov__row--top">
          <section className="kov-card kov-realm">
            <img className="kov-realm__crest" src="/ui/kingdom-crest.png" alt="" aria-hidden />
            <div className="kov-realm__info">
              <h3 className="kov-card__title">
                <Icon g={G.crown} />
                {tr(player.name)}
              </h3>
              <dl className="kov-kv">
                <div>
                  <dt>
                    <Icon g={G.castle} />
                    {tr('Capital')}
                  </dt>
                  <dd>
                    <button className="kov-link" onClick={() => onOpen('provinces')}>
                      {capital?.name ?? '—'}
                      <Icon g={G.link} />
                    </button>
                  </dd>
                </div>
                <div>
                  <dt>
                    <Icon g={G.map} />
                    {tr('Provinces')}
                  </dt>
                  <dd>{totals.provinces}</dd>
                </div>
                <div>
                  <dt>
                    <Icon g={G.tower} />
                    {tr('Garrisons')}
                  </dt>
                  <dd>{totals.garrison}</dd>
                </div>
                <div>
                  <dt>
                    <Icon g={G.people} />
                    {tr('Population (est.)')}
                  </dt>
                  <dd>{population.toLocaleString('en-US')}</dd>
                </div>
              </dl>
            </div>
            <img className="kov-realm__art" src="/ui/kingdom-castle-2.png" alt="" aria-hidden />
          </section>

          <section className="kov-balance2">
            <h3 className="kov-balance2__title">{tr('Annual balance')}</h3>
            {[
              { key: 'gold', label: 'Gold', v: economy.netGold },
              { key: 'food', label: 'Food', v: economy.netFood },
            ].map((row) => (
              <div key={row.key} className={`kov-balance2__row kov-balance2__row--${row.key}`}>
                <span className="kov-balance2__label">{tr(row.label)}</span>
                <b className={`kov-pill ${row.v < 0 ? 'kov-pill--neg' : row.v > 0 ? 'kov-pill--pos' : 'kov-pill--flat'}`}>
                  <span className="kov-pill__text">
                    {signed(row.v)} {tr('/yr')}
                  </span>
                  {row.v !== 0 && (
                    <svg viewBox="0 0 24 24" aria-hidden className="kov-pill__arrow">
                      <path d={row.v > 0 ? 'M12 3l8 9h-5v9h-6v-9H4z' : 'M12 21l8-9h-5V3h-6v9H4z'} fill="currentColor" />
                    </svg>
                  )}
                </b>
              </div>
            ))}
          </section>
        </div>

        <h3 className="kov__heading">
          <Icon g={G.crown} />
          {tr('Kingdom indicators')}
        </h3>
        <div className="kov-stats">
          {stats.map((s) => (
            <div
              key={s.label}
              className="kov-stat kov-stat--art"
              style={{ backgroundImage: `url(/ui/stat-${s.art}-2.png)` }}
              title={`${tr(s.label)}: ${s.label === 'Diplomacy' ? signed(diplomacy) : s.value}`}
            >
              <Trend delta={s.delta} />
              <span className="kov-stat__label">{tr(s.label)}</span>
              <Segments value={s.value} max={s.max} tone={s.tone} />
            </div>
          ))}
        </div>

        <div className="kov__row kov__row--bottom">
          <section className="kov-card kov-mapcard">
            <h3 className="kov-card__title">
              {tr('Kingdom map')}
              <button className="kov-iconbtn" onClick={onShowMap} aria-label={tr('Show the map')}>
                <Icon g={G.expand} />
              </button>
            </h3>
            <MiniMap state={state} onShowMap={onShowMap} />
          </section>

          <div className="kov__stack">
            <section className="kov-card kov-trends">
              <h3 className="kov-card__title">
                {tr('Kingdom trends')} <small>({tr('by year')})</small>
                <button className="kov-ledger kov-ledger--inline" onClick={onOpenLedger}>
                  <Icon g={G.book} />
                  {tr('Open the full ledger')}
                  <Icon g={G.arrow} />
                </button>
              </h3>
              <TrendChart state={state} />
            </section>
          </div>
        </div>

      </div>

      <aside className="kov__side">
        <section className="kov-card kov-goal">
          <h3 className="kov-card__title">
            <Icon g={G.target} />
            {tr('Campaign objective')}
          </h3>
          {primary ? (
            <>
              <label className="kov-goal__label" htmlFor="kov-objective">
                {tr('Primary objective')}
              </label>
              <select
                id="kov-objective"
                className="kov-goal__select"
                title={tr(primary.definition.description)}
                value={primary.definition.id}
                onChange={(e) => onSetObjective(e.target.value)}
              >
                {objectives.map((o) => (
                  <option key={o.definition.id} value={o.definition.id}>
                    {tr(o.definition.name)}
                  </option>
                ))}
              </select>
              <div className="kov-goal__body">
                <span className="kov-goal__bar">
                  <i style={{ width: `${pctOf(primary.progress.current, primary.progress.target)}%` }} />
                </span>
                <span className="kov-goal__num">
                  {primary.state?.status === 'completed'
                    ? '✓'
                    : primary.state?.status === 'failed'
                      ? '✗'
                      : `${primary.progress.current} / ${primary.progress.target}`}
                </span>
              </div>
              <p className="kov-goal__reward">
                <b>{tr('Reward:')}</b> {tr(primary.definition.reward)}
              </p>
              {others.length > 0 && (
                <>
                  <h4 className="kov-goal__others">{tr('Other ambitions')}</h4>
                  <ul className="kov-goal__list">
                    {others.map((o) => {
                      const p = pctOf(o.progress.current, o.progress.target);
                      return (
                        <li key={o.definition.id} className={`kov-goal__item kov-goal__item--${o.state?.status ?? 'active'}`}>
                          <button onClick={() => onSetObjective(o.definition.id)} title={tr(o.definition.description)}>
                            <span>{tr(o.definition.name)}</span>
                            <span className="kov-goal__mini" aria-hidden>
                              <i style={{ width: `${p}%` }} />
                            </span>
                            <span className="kov-goal__pct">
                              {o.state?.status === 'completed' ? '✓' : o.state?.status === 'failed' ? '✗' : `${p}%`}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </>
          ) : (
            <p className="kov-empty">—</p>
          )}
        </section>

        <section className="kov-card kov-pending">
          <h3 className="kov-card__title">
            <Icon g={G.alert} className="kov__icon kov__icon--alert" />
            {tr('Pending decisions')} ({state.activeEvents.length + modifiers.filter((m) => m.tone === 'bad').length})
          </h3>
          <ul className="kov-rows">
            {state.activeEvents.map((e) => {
              const def = getEventDefinition(e.definitionId);
              return (
                <li key={e.instanceId}>
                  <button onClick={() => onOpen('events')}>
                    <Icon g={G.scroll} />
                    <span>{tr(eventText(state, e, def.name))}</span>
                    <Icon g={G.chevron} className="kov__chev" />
                  </button>
                </li>
              );
            })}
            {modifiers
              .filter((m) => m.tone === 'bad')
              .map((m) => (
                <li key={m.text}>
                  <button onClick={() => onOpen('economy')}>
                    <Icon g={G.sword} />
                    <span>{tr(m.text)}</span>
                    <Icon g={G.chevron} className="kov__chev" />
                  </button>
                </li>
              ))}
            {state.activeEvents.length === 0 && modifiers.every((m) => m.tone !== 'bad') && (
              <li className="kov-empty">{tr('Nothing awaits your decision.')}</li>
            )}
          </ul>
        </section>

        <section className="kov-card kov-upcoming">
          <h3 className="kov-card__title">
            <Icon g={G.hourglass} />
            {tr('Upcoming')}
          </h3>
          {upcoming.length === 0 ? (
            <p className="kov-empty">{tr('No consequences are pending.')}</p>
          ) : (
            <ul className="kov-list">
              {upcoming.map((d) => (
                <li key={d.id}>
                  <Icon g={G.scroll} />
                  <span className="kov-list__text">{tr(d.description)}</span>
                  <span className="kov-list__when">{tr(`in ${Math.max(0, d.triggerYear - state.year)} years`)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
