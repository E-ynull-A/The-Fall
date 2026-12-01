import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../../i18n/i18n';
import type { GameState } from '../../types/game';
import type { ProvinceId } from '../../types/province';
import { getKingdomList } from '../../engine/selectors';
import { KingdomMap4K } from './KingdomMap4K';
import { ProvinceTooltip } from './ProvinceTooltip';
import { RealmCrest } from '../common/RealmCrest';

interface MapPanelProps {
  state: GameState;
  selectedId: ProvinceId | null;
  onSelect: (id: ProvinceId | null) => void;
  /** While an operation awaits a target: the provinces that may be chosen. */
  targetIds?: ProvinceId[] | null;
}

/** How long the pointer rests on a province before its card opens. */
const TOOLTIP_DELAY_MS = 500;

interface Hover {
  id: ProvinceId;
  x: number;
  y: number;
}

/** The atlas frame: map, hover tooltip and legend. */
export function MapPanel({ state, selectedId, onSelect, targetIds = null }: MapPanelProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  const onHover = useCallback((id: ProvinceId | null, clientX?: number, clientY?: number) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!id || !rect || clientX === undefined || clientY === undefined) {
      setHover(null);
      return;
    }
    setHover({ id, x: clientX - rect.left, y: clientY - rect.top });
  }, []);

  // The outline follows the pointer at once; the card waits a moment so it does not
  // flash up while the pointer is just passing over the map.
  const hoverId = hover?.id ?? null;
  const [tipId, setTipId] = useState<ProvinceId | null>(null);
  useEffect(() => {
    setTipId(null);
    if (!hoverId) return;
    const timer = window.setTimeout(() => setTipId(hoverId), TOOLTIP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hoverId]);

  const width = frame.current?.clientWidth ?? 0;
  const height = frame.current?.clientHeight ?? 0;

  return (
    <div className="atlas" ref={frame} onClick={(e) => e.target === e.currentTarget && onSelect(null)}>
      <KingdomMap4K state={state} selectedId={selectedId} onSelect={onSelect} hoveredId={hover?.id ?? null} onHover={onHover} targetIds={targetIds} />
      {hover && tipId === hover.id && <ProvinceTooltip state={state} provinceId={hover.id} x={hover.x} y={hover.y} flip={hover.x > width - 490} flipY={hover.y > height - 220} />}
      <div className="atlas__legend" aria-label={tr('Map legend')}>
        {getKingdomList(state).map((k) => (
          <span key={k.id} className="legend__item">
            <RealmCrest kingdom={k} className="legend__crest" decorative />
            {k.shortName}
            {k.isPlayer && <em className="legend__you"> {tr('(you)')}</em>}
          </span>
        ))}
        <span className="legend__item">
          <span className="legend__swatch legend__swatch--claim" />
          {tr('Ancestral claim')}
        </span>
      </div>
    </div>
  );
}
