import { tr } from '../../i18n/i18n';
import { useState } from 'react';
import type { GameState } from '../../types/game';
import { SCENARIOS } from '../../data/scenarios/scenarios';
import { listSaves, loadGame, type SlotId } from '../../services/SaveService';
import { SaveSlots } from './SaveSlots';
import { HowToPlay } from './HowToPlay';
import { LanguageSwitch } from './LanguageSwitch';
import type { Lang } from '../../i18n/i18n';

interface Props {
  onNewCampaign: () => void;
  onScenario: (id: string) => void;
  onLoad: (state: GameState) => void;
  onLanguage: (lang: Lang) => void;
}

type View = 'main' | 'scenarios' | 'load' | 'help';

const Icon = {
  plus: (
    <svg viewBox="0 0 24 24" aria-hidden className="title__icon">
      <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  book: (
    <svg viewBox="0 0 24 24" aria-hidden className="title__icon">
      <path d="M2 5.5c3-1.2 6.5-1.2 9.2.6v13.4c-2.7-1.6-6.2-1.6-9.2-.6zM22 5.5c-3-1.2-6.5-1.2-9.2.6v13.4c2.7-1.6 6.2-1.6 9.2-.6z" fill="currentColor" />
    </svg>
  ),
  load: (
    <svg viewBox="0 0 24 24" aria-hidden className="title__icon">
      <path d="M12 3v11M7 9.5l5 5 5-5M4 19.5h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  gear: (
    <svg viewBox="0 0 24 24" aria-hidden className="title__icon">
      <path
        d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.7v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  ),
  play: (
    <svg viewBox="0 0 24 24" aria-hidden className="title__icon">
      <path d="M6 3.5l15 8.5-15 8.5z" fill="currentColor" />
    </svg>
  ),
};


export function TitleScreen({ onNewCampaign, onScenario, onLoad, onLanguage }: Props) {
  const [view, setView] = useState<View>('main');
  const [error, setError] = useState<string | null>(null);
  const saves = listSaves();
  const auto = saves[0];

  const load = (slot: SlotId) => {
    const result = loadGame(slot);
    if (result.ok) onLoad(result.state);
    else setError(result.error);
  };

  return (
    <div className="title">
      <div className="title__card">
        <img className="title__crest" src="/ui/title-crest.png" alt="" aria-hidden />
        <div className="title__lang">
          <LanguageSwitch onChange={onLanguage} />
        </div>
        <p className="title__kicker">{tr('A game of governing a fragile kingdom')}</p>
        <h1 className="title__name">{tr('The Fall')}</h1>
        <div className="title__rule" aria-hidden>
          <span />
          <svg viewBox="0 0 32 22">
            <path d="M2 18L4 5l6.5 6L16 2l5.5 9L28 5l2 13z" fill="currentColor" />
            <rect x="2" y="18.5" width="28" height="3" rx="0.8" fill="currentColor" />
          </svg>
          <span />
        </div>
        <p className="title__quote">{tr('“You cannot save everything. You can only decide what is worth saving.”')}</p>

        {view === 'main' && (
          <nav className="title__menu" aria-label={tr('Main menu')}>
            {auto && (
              <button className="title__btn title__btn--main title__btn--continue" onClick={() => load('auto')}>
                {Icon.play}
                <i className="title__sep" aria-hidden />
                <span>{tr(`Continue · ${auto.mode === 'scenario' ? 'Scenario' : 'Campaign'}, ${auto.year}`)}</span>
              </button>
            )}
            <button className="title__btn title__btn--new" onClick={onNewCampaign}>
              {Icon.plus}
              <i className="title__sep" aria-hidden />
              <span>{tr('New Campaign')}</span>
            </button>
            <button className="title__btn title__btn--scenarios" onClick={() => setView('scenarios')}>
              {Icon.book}
              <i className="title__sep" aria-hidden />
              <span>{tr('Scenarios')}</span>
            </button>
            <button className="title__btn title__btn--load" onClick={() => setView('load')}>
              {Icon.load}
              <i className="title__sep" aria-hidden />
              <span>{tr('Load Game')}</span>
            </button>
            <button className="title__btn title__btn--help" onClick={() => setView('help')}>
              {Icon.gear}
              <i className="title__sep" aria-hidden />
              <span>{tr('How to Play')}</span>
            </button>
          </nav>
        )}

        {view === 'help' && (
          <div className="title__panel title__panel--help">
            <HowToPlay />
            <button className="btn btn--ghost" onClick={() => setView('main')}>{tr('Back')}</button>
          </div>
        )}

        {view === 'scenarios' && (
          <div className="title__panel">
            <ul className="scenario-list">
              {SCENARIOS.map((sc) => (
                <li key={sc.id}>
                  <button className="scenario" onClick={() => onScenario(sc.id)}>
                    <span className="scenario__name">{tr(sc.name)}</span>
                    <span className="scenario__desc">{tr(sc.description)}</span>
                    <span className="scenario__limit">{sc.yearLimit}{' '}{tr('years')}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn btn--ghost" onClick={() => setView('main')}>{tr('Back')}</button>
          </div>
        )}

        {view === 'load' && (
          <div className="title__panel">
            <SaveSlots saves={saves} onLoad={load} />
            <button className="btn btn--ghost" onClick={() => setView('main')}>{tr('Back')}</button>
          </div>
        )}
        {error && <p className="title__error">{tr(error)}</p>}
      </div>
    </div>
  );
}
