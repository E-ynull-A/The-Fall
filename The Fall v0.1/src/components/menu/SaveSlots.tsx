import { tr } from '../../i18n/i18n';
import type { SaveSummary, SlotId } from '../../services/SaveService';
import { SLOTS } from '../../services/SaveService';

interface Props {
  saves: (SaveSummary | null)[];
  onLoad?: (slot: SlotId) => void;
  onSave?: (slot: SlotId) => void;
  onDelete?: (slot: SlotId) => void;
}

const SLOT_NAME: Record<SlotId, string> = { auto: 'Autosave', slot1: 'Slot I', slot2: 'Slot II', slot3: 'Slot III' };

function when(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

const QuillIcon = () => (
  <svg className="slot__icon" viewBox="0 0 24 24" aria-hidden>
    <path d="M20.5 2.5C13 3 7.5 8.5 5.5 15.5l-1.6 5.3 1.2.4 1.5-3.6c5.6-.4 10-4 12-9.6-1.3.6-2.6.9-4 .9 2.6-1.5 4.4-3.6 5.9-6.4z" fill="currentColor" />
    <path d="M6.5 17.2c2.2-4.2 5.2-7.5 9-9.9" fill="none" stroke="#2a1d0c" strokeWidth="0.8" />
  </svg>
);
const DiskIcon = () => (
  <svg className="slot__icon" viewBox="0 0 24 24" aria-hidden>
    <path d="M4 3h13l3 3v15H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M7 3v6h9V3M7 21v-7h10v7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="12.5" y="4.5" width="2" height="3" fill="currentColor" />
  </svg>
);
const PenIcon = () => (
  <svg className="btn__icon" viewBox="0 0 24 24" aria-hidden>
    <path d="M4 20l1-4.5L16 4.5l3.5 3.5-11 11z" fill="currentColor" />
  </svg>
);
const LoadIcon = () => (
  <svg className="btn__icon" viewBox="0 0 24 24" aria-hidden>
    <path d="M12 3v12M7 10l5 5 5-5M4 20h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Save slots, used both on the title screen (load) and in-game (save/load). */
export function SaveSlots({ saves, onLoad, onSave, onDelete }: Props) {
  return (
    <ul className="slots">
      {SLOTS.map((slot, i) => {
        const save = saves[i] ?? null;
        const canSave = onSave && slot !== 'auto';
        return (
          <li key={slot} className={`slot ${slot === 'auto' ? 'slot--auto' : ''}`}>
            {slot === 'auto' ? <QuillIcon /> : <DiskIcon />}
            <div className="slot__info">
              <span className="slot__name">{tr(SLOT_NAME[slot])}</span>
              {save ? (
                <span className="slot__meta">
                  {tr(save.label)} · {save.status !== 'ongoing' ? `${save.status} · ` : ''}{tr('saved')}{' '}{when(save.savedAt)}
                </span>
              ) : (
                <span className="slot__meta slot__meta--empty">{tr('Empty')}</span>
              )}
            </div>
            <div className="slot__actions">
              {canSave && (
                <button className="btn btn--small btn--secondary" onClick={() => onSave(slot)}>
                  <PenIcon />
                  {tr('Save here')}
                </button>
              )}
              {onLoad && (
                <button className="btn btn--small btn--primary" disabled={!save} onClick={() => onLoad(slot)}>
                  <LoadIcon />
                  {tr('Load')}
                </button>
              )}
              {onDelete && save && slot !== 'auto' && (
                <button className="btn btn--small btn--ghost" onClick={() => onDelete(slot)} aria-label={`Delete ${tr(SLOT_NAME[slot])}`}>{tr('Delete')}</button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
