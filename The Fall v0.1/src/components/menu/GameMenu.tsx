import { tr } from '../../i18n/i18n';
import { useState } from 'react';
import type { GameState } from '../../types/game';
import { deleteSave, listSaves, loadGame, saveGame, type SlotId } from '../../services/SaveService';
import { Modal } from '../common/Modal';
import { SaveSlots } from './SaveSlots';
import { HowToPlay } from './HowToPlay';
import { LanguageSwitch } from './LanguageSwitch';
import type { Lang } from '../../i18n/i18n';
import { isMuted, setMuted } from '../../services/AudioService';

interface Props {
  state: GameState;
  onClose: () => void;
  onLoad: (state: GameState) => void;
  onExit: () => void;
  onLanguage: (lang: Lang) => void;
}

/** In-game menu: save, load, leave. */
export function GameMenu({ state, onClose, onLoad, onExit, onLanguage }: Props) {
  const [saves, setSaves] = useState(() => listSaves());
  const [message, setMessage] = useState<string | null>(null);
  const [muted, setMutedState] = useState(isMuted());
  const [help, setHelp] = useState(false);

  const save = (slot: SlotId) => {
    const ok = saveGame(state, slot);
    setMessage(ok ? 'The chronicle has been saved.' : 'Could not save: browser storage is unavailable or full.');
    setSaves(listSaves());
  };
  const load = (slot: SlotId) => {
    const result = loadGame(slot);
    if (result.ok) onLoad(result.state);
    else setMessage(result.error);
  };
  const remove = (slot: SlotId) => {
    deleteSave(slot);
    setSaves(listSaves());
  };

  return (
    <Modal
      className="archive"
      title={tr('The Royal Archive')}
      subtitle={`Anno Domini ${state.year} · the game also saves itself at every End Year`}
      onClose={onClose}
      adornment={
        <>
          <img className="archive__crest" src="/ui/archive-crest.png" alt="" aria-hidden />
          <img className="archive__banner" src="/ui/archive-banner.png" alt="" aria-hidden />
        </>
      }
      footer={
        <>
          <img className="archive__books" src="/ui/archive-books.png" alt="" aria-hidden />
          <button className="btn archive__back" onClick={onExit}>
            <svg viewBox="0 0 24 24" aria-hidden className="btn__icon">
              <path d="M10 5L4 11l6 6M4.5 11H14a6 6 0 0 1 6 6v2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {tr('Return to title')}
          </button>
          <button className="btn archive__resume" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden className="btn__icon">
              <path d="M7 4l13 8-13 8z" fill="currentColor" />
            </svg>
            {tr('Resume')}
          </button>
        </>
      }
    >
      <SaveSlots saves={saves} onSave={save} onLoad={load} onDelete={remove} />
      {message && <p className="notice">{tr(message)}</p>}
      <div className="archive__options">
        <LanguageSwitch onChange={onLanguage} />
        <label className="archive__check">
          <input
            type="checkbox"
            checked={!muted}
            onChange={(e) => {
              setMuted(!e.target.checked);
              setMutedState(!e.target.checked);
            }}
          />
          <span>{tr('Sound effects')}</span>
        </label>
        <button className="btn archive__help" onClick={() => setHelp(!help)}>
          <svg viewBox="0 0 24 24" aria-hidden className="btn__icon">
            <path d="M7 4l13 8-13 8z" fill="currentColor" />
          </svg>
          {tr(help ? 'Hide guide' : 'How to play')}
        </button>
      </div>
      {help && <HowToPlay />}
    </Modal>
  );
}
