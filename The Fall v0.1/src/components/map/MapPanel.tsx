import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameState } from '../../types/game';
import type { ProvinceId } from '../../types/province';
import { KingdomMap4K } from './KingdomMap4K';
import { ProvinceTooltip } from './ProvinceTooltip';

interface MapPanelProps {
  state: GameState;
  selectedId: ProvinceId | null;
  onSelect: (id: ProvinceId | null) => void;
  /** While an operation awaits a target: the provinces that may be chosen. */
  targetIds?: ProvinceId[] | null;
}

interface Card {
  id: ProvinceId;
  x: number;
  y: number;
}

/** The atlas frame: map and the province card, which opens where a province is clicked. */
export function MapPanel({ state, selectedId, onSelect, targetIds = null }: MapPanelProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<ProvinceId | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  /** Last pointer (or keyboard focus) position, relative to the frame. */
  const lastPt = useRef({ x: 0, y: 0 });
  /** Where the current press started (client pixels), to tell a drag from a click. */
  const downPt = useRef<{ x: number; y: number } | null>(null);

  const toFrame = (clientX: number, clientY: number) => {
    const rect = frame.current?.getBoundingClientRect();
    return rect ? { x: clientX - rect.left, y: clientY - rect.top } : { x: 0, y: 0 };
  };

  // Hover only lights the outline; the card waits for a click.
  const onHover = useCallback((id: ProvinceId | null, clientX?: number, clientY?: number) => {
    if (id && clientX !== undefined && clientY !== undefined) lastPt.current = toFrame(clientX, clientY);
    setHoveredId(id);
  }, []);

  /** A click on the map selects the province and opens its card at the click. */
  const select = useCallback(
    (id: ProvinceId | null) => {
      // A second click on the selected province closes its card and the selection; if the
      // card was already closed by moving the map, the click reopens it instead.
      if (id && id === selectedId && !targetIds) {
        if (card) {
          setCard(null);
          onSelect(null);
        } else {
          setCard({ id, ...lastPt.current });
        }
        return;
      }
      setCard(id && !targetIds ? { id, ...lastPt.current } : null);
      onSelect(id);
    },
    [onSelect, targetIds, card, selectedId],
  );

  // The card belongs to the map selection: it closes when the selection moves elsewhere
  // (another province picked in a panel, deselected, or a targeting pick started).
  useEffect(() => {
    if (card && (card.id !== selectedId || targetIds)) setCard(null);
  }, [selectedId, targetIds, card]);

  const width = frame.current?.clientWidth ?? 0;
  const height = frame.current?.clientHeight ?? 0;

  return (
    <div
      className="atlas"
      ref={frame}
      onPointerDownCapture={(e) => {
        lastPt.current = toFrame(e.clientX, e.clientY);
        downPt.current = { x: e.clientX, y: e.clientY };
      }}
      // The card stays where it was opened, so it closes as soon as the map moves under
      // it (a drag or a wheel zoom); otherwise it would point at the wrong place.
      onPointerMoveCapture={(e) => {
        const d = downPt.current;
        if (card && d && e.buttons & 1 && Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 5) setCard(null);
      }}
      onPointerUpCapture={() => (downPt.current = null)}
      onWheelCapture={() => card && setCard(null)}
      onClick={(e) => e.target === e.currentTarget && select(null)}
    >
      <KingdomMap4K state={state} selectedId={selectedId} onSelect={select} hoveredId={hoveredId} onHover={onHover} targetIds={targetIds} />
      {card && (
        <ProvinceTooltip
          state={state}
          provinceId={card.id}
          x={card.x}
          y={card.y}
          flip={card.x > width - 490}
          flipY={card.y > height - 290}
        />
      )}
    </div>
  );
}
