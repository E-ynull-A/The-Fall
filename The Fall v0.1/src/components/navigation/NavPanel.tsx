import type { Dispatch } from 'react';
import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { Province, ProvinceId } from '../../types/province';
import type { GameAction } from '../../engine/GameEngine';
import { computeEconomy } from '../../engine/EconomyManager';
import { getProvincesOwnedBy } from '../../engine/selectors';
import { NAV_SECTIONS, type NavSectionId } from './navConfig';
import type { NavAction } from './useNavigation';
import type { StartTargeting } from './targeting';
import { ProvinceOps } from './ProvinceOps';
import { PoliticsSection } from './PoliticsSection';
import { KingdomOverview } from './KingdomOverview';
import { NavIcon } from './NavIcons';
import { getPlayerKingdom } from '../../engine/selectors';
import { ProvincesView } from './ProvincesView';
import { EconomyHeader } from './EconomyHeader';
import { EconomyBalance } from './EconomyBalance';
import { EconomyProvinces } from './EconomyProvinces';
import { EconomyTaxes } from './EconomyTaxes';
import { DiplomacyView } from './DiplomacyView';
import { EventsView } from './EventsView';
import { ArmyView } from './ArmyView';
import { ObjectivesSection } from '../sidebar/ObjectivesSection';
import { EventsSection } from '../sidebar/EventsSection';
import { MilitaryModal } from '../combat/MilitaryModal';
import { DiplomacyModal } from '../diplomacy/DiplomacyModal';
import { TaxControl } from '../provinces/ProvinceActions';

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  section: NavSectionId;
  open: boolean;
  dispatchNav: (a: NavAction) => void;
  selected: Province | undefined;
  onSelect: (id: ProvinceId | null) => void;
  onAttack: (id: ProvinceId) => void;
  onBattle: () => void;
  startTargeting: StartTargeting;
}

/** The expandable navigation panel (push layout: it takes a grid column, never covers the map). */
export function NavPanel(props: Props) {
  const { state, dispatch, section, open, dispatchNav, selected, onSelect, onAttack, onBattle, startTargeting } = props;
  const def = NAV_SECTIONS.find((s) => s.id === section)!;
  const economy = computeEconomy(state, state.playerKingdomId);
  const noop = () => undefined;

  let content: JSX.Element;
  switch (section) {
    case 'kingdom':
      content = (
        <KingdomOverview
          state={state}
          economy={economy}
          onOpen={(id) => dispatchNav({ type: 'OPEN_SECTION', id })}
          onShowMap={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })}
          onOpenLedger={() => dispatchNav({ type: 'OPEN_SECTION', id: 'economy' })}
          onSetObjective={(objectiveId) => dispatch({ type: 'SET_PRIMARY_OBJECTIVE', objectiveId })}
        />
      );
      break;
    case 'provinces':
      content = (
        <ProvincesView
          state={state}
          dispatch={dispatch}
          selected={selected}
          onSelect={onSelect}
          onAttack={onAttack}
          startTargeting={startTargeting}
          onClosePanel={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })}
        />
      );
      break;
    case 'economy':
      content = (
        <>
          <h3 className="acc__sub">{tr('Tax policy')}</h3>
          {getProvincesOwnedBy(state, state.playerKingdomId).map((p) => (
            <div key={p.id} className="taxrow">
              <span className="taxrow__name">{p.name}</span>
              <TaxControl state={state} province={p} dispatch={dispatch} />
            </div>
          ))}
        </>
      );
      break;
    case 'military':
      content = (
        <>
          <h3 className="acc__sub">{tr('Operations')}</h3>
          <ProvinceOps
            state={state}
            dispatch={dispatch}
            startTargeting={startTargeting}
            onAttack={onAttack}
            kinds={['recruit', 'attack', 'build_defenses']}
          />
          <MilitaryModal state={state} dispatch={dispatch} onAttack={onAttack} onClose={noop} onBattle={onBattle} bare />
        </>
      );
      break;
    case 'diplomacy':
      content = <DiplomacyModal state={state} dispatch={dispatch} onClose={noop} bare />;
      break;
    case 'politics':
      content = (
        <PoliticsSection
          state={state}
          economy={economy}
          dispatch={dispatch}
          startTargeting={startTargeting}
          onAttack={onAttack}
          onSelect={(id) => onSelect(id)}
        />
      );
      break;
    case 'events':
      content = <EventsSection state={state} />;
      break;
    case 'objectives':
      content = <ObjectivesSection state={state} dispatch={dispatch} />;
      break;
  }

  const subtitle =
    section === 'kingdom' ? tr(`Overview: ${getPlayerKingdom(state).name}`) : tr(def.hint);

  return (
    <aside id="nav-panel" className={`navpanel navpanel--${section}`} aria-label={tr(def.label)} aria-hidden={!open}>
      <img className="navpanel__ribbon" src="/ui/archive-banner.png" alt="" aria-hidden />
      <img className="navpanel__scene" src="/ui/panel-castle.png" alt="" aria-hidden />
      <header className="navpanel__head">
        <span className="navpanel__icon">
          <NavIcon id={section} />
        </span>
        <div className="navpanel__titles">
          <h2 className="navpanel__title">{tr(def.label)}</h2>
          <p className="navpanel__subtitle">{subtitle}</p>
        </div>
        <button
          className="navpanel__close"
          onClick={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })}
          aria-label={tr('Close')}
          title={tr('Close')}
        >
          ×
        </button>
      </header>
      <div className="navpanel__body">
        {section === 'economy' && (
          <EconomyHeader state={state} economy={economy} onClose={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })} />
        )}
        {section === 'economy' ? (
          <div className="ecov">
            <EconomyBalance economy={economy} />
            <div className="ecov__main">
              <EconomyProvinces state={state} economy={economy} />
              <EconomyTaxes state={state} economy={economy} dispatch={dispatch} />
            </div>
          </div>
        ) : section === 'military' ? (
          <ArmyView
            state={state}
            economy={economy}
            dispatch={dispatch}
            onAttack={onAttack}
            onBattle={onBattle}
            startTargeting={startTargeting}
            onClose={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })}
          />
        ) : section === 'events' ? (
          <EventsView state={state} onClose={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })} />
        ) : section === 'diplomacy' ? (
          <DiplomacyView state={state} dispatch={dispatch} onClose={() => dispatchNav({ type: 'SET_MODE', mode: 'compact' })} />
        ) : section === 'kingdom' || section === 'provinces' ? (
          content
        ) : (
          <div className="kov-card navpanel__card">{content}</div>
        )}
      </div>
      <img className="navpanel__decor" src="/ui/panel-decor.png" alt="" aria-hidden />
    </aside>
  );
}
