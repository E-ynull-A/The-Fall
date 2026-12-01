import { tr } from "../../i18n/i18n";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { GameState } from "../../types/game";
import type { ProvinceId } from "../../types/province";
import { PROVINCE_TYPES } from "../../data/provinces/provinceTypes";
import {
  PAINTED_MAP,
  PAINTED_OWNER,
  PAINTED_PROVINCES,
  paintedPath,
} from "../../data/provinces/paintedMap";

interface KingdomMapProps {
  state: GameState;
  selectedId: ProvinceId | null;
  onSelect: (id: ProvinceId | null) => void;
  hoveredId: ProvinceId | null;
  /** Called with the province under the pointer (or focused), and the pointer position in client pixels. */
  onHover: (id: ProvinceId | null, clientX?: number, clientY?: number) => void;
  targetIds?: ProvinceId[] | null;
}

/** The painting is shown slightly cropped at the bottom (open sea only); the top is kept so no land is cut. */
const VIEW_TOP = 2;
const VIEW_H = 996;
/** Slight horizontal stretch so the map uses more of the wide frame. Overlays share the same transform. */
const STRETCH_X = 1.08;

/** Zoom limits (1 = whole map). */
const MIN_ZOOM = 1;
const MAX_ZOOM = 2;

interface View {
  zoom: number;
  /** Centre of the visible area, in map units. */
  cx: number;
  cy: number;
}

/** Pre-rendered base layer (painting + feathered edge + side mist), in map units. */
const BASE_SRC = "/map/realm-base.webp";
const BASE = { x: -600, y: -200, w: 2736, h: 1424 };

const PATHS = Object.fromEntries(
  Object.entries(PAINTED_PROVINCES).map(([id, p]) => [
    id,
    paintedPath(p.points),
  ]),
) as Record<ProvinceId, string>;

/**
 * Interactive atlas over the painted realm map. The artwork is shown as-is; each
 * province is a transparent SVG shape on top of its painted area that handles
 * hover, selection and targeting. Rendering only: ownership, claims and
 * neighbors are read from GameState.
 */
export function KingdomMap({
  state,
  selectedId,
  onSelect,
  hoveredId,
  onHover,
  targetIds = null,
}: KingdomMapProps) {
  const { width: W } = PAINTED_MAP;
  const targets = targetIds ? new Set(targetIds) : null;
  const provinces = Object.values(state.provinces).filter((p) => PATHS[p.id]);
  const selected = selectedId ? state.provinces[selectedId] : undefined;
  const neighborIds = new Set(targetIds ? [] : (selected?.neighbors ?? []));

  // ── Zoom and pan ──
  const baseW = W * STRETCH_X;
  const home: View = { zoom: 1, cx: baseW / 2, cy: VIEW_TOP + VIEW_H / 2 };
  const [view, setView] = useState<View>(home);
  const svgRef = useRef<SVGSVGElement>(null);
  const hoverRef = useRef<SVGSVGElement>(null);
  /** The view being shown right now (ahead of React state while dragging). */
  const live = useRef<View>(view);
  const [box, setBox] = useState({ w: 0, h: 0 });

  // Track the map element's size (the pan/zoom transform is computed in screen pixels).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const ro = new ResizeObserver(() => setBox({ w: svg.clientWidth, h: svg.clientHeight }));
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  /** Map units per screen pixel at zoom 1 (the painting is fitted with "meet"). */
  const unitsPerPx = () => {
    const w = box.w || 1;
    const h = box.h || 1;
    return Math.max(baseW / w, VIEW_H / h);
  };
  /**
   * Pan and zoom are a CSS transform on the two map layers, so moving the map never
   * re-renders or re-filters the SVG; the browser only moves the already-painted image.
   */
  const transformFor = (v: View) => {
    const s = unitsPerPx();
    const ox = (box.w - baseW / s) / 2;
    const oy = (box.h - VIEW_H / s) / 2;
    const px = ox + v.cx / s;
    const py = oy + (v.cy - VIEW_TOP) / s;
    const tx = box.w / 2 - v.zoom * px;
    const ty = box.h / 2 - v.zoom * py;
    return `translate(${tx}px, ${ty}px) scale(${v.zoom})`;
  };
  const applyTransform = (v: View) => {
    const t = transformFor(v);
    if (svgRef.current) svgRef.current.style.transform = t;
    if (hoverRef.current) hoverRef.current.style.transform = t;
  };
  // Keep the DOM in step with the committed view (wheel zoom, reset, resize). Only when
  // the view or the size changes, never mid-drag (other re-renders must not snap it back).
  useEffect(() => {
    if (drag.current?.moved) return;
    live.current = view;
    applyTransform(view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, box]);
  useEffect(() => {
    svgRef.current?.classList.toggle("atlas-map--zoomed", view.zoom > 1);
  });
  const clampView = (v: View): View => {
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom));
    const hw = baseW / zoom / 2;
    const hh = VIEW_H / zoom / 2;
    return {
      zoom,
      cx: Math.min(baseW - hw, Math.max(hw, v.cx)),
      cy: Math.min(VIEW_TOP + VIEW_H - hh, Math.max(VIEW_TOP + hh, v.cy)),
    };
  };
  /** Client pixels to map units. */
  const toMap = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };

  // Mouse wheel zooms towards the pointer (non-passive so the page does not scroll).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const at = toMap(e.clientX, e.clientY);
      if (!at) return;
      setView(() => {
        const v = live.current;
        const zoom = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, v.zoom * Math.exp(-e.deltaY * 0.0015)),
        );
        const k = v.zoom / zoom;
        // keep the point under the pointer still
        return clampView({
          zoom,
          cx: at.x + (v.cx - at.x) * k,
          cy: at.y + (v.cy - at.y) * k,
        });
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  });

  // Drag to pan when zoomed in. A drag never counts as a click.
  const drag = useRef<{
    x: number;
    y: number;
    cx: number;
    cy: number;
    moved: boolean;
  } | null>(null);
  const dragged = useRef(false);
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || live.current.zoom <= 1) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      cx: live.current.cx,
      cy: live.current.cy,
      moved: false,
    };
    dragged.current = false;
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    const svg = svgRef.current;
    if (!d || !svg) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      svg.setPointerCapture(e.pointerId);
      svg.classList.add("atlas-map--panning");
      hoverRef.current?.classList.add("atlas-map--panning");
      onHover(null);
    }
    // pixels → map units at the current scale; the transform is written straight to the
    // DOM once per frame, React state is updated when the drag ends
    const scale = unitsPerPx() / live.current.zoom;
    live.current = clampView({
      zoom: live.current.zoom,
      cx: d.cx - dx * scale,
      cy: d.cy - dy * scale,
    });
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        applyTransform(live.current);
      });
    }
  };
  const frame = useRef(0);
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (drag.current?.moved) {
      dragged.current = true;
      svgRef.current?.releasePointerCapture(e.pointerId);
      svgRef.current?.classList.remove("atlas-map--panning");
      hoverRef.current?.classList.remove("atlas-map--panning");
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      setView(live.current);
    }
    drag.current = null;
  };

  const handleKey = (e: KeyboardEvent, id: ProvinceId) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id === selectedId ? null : id);
    }
  };

  // The painted map and its overlays only change with the game state, the selection or
  // the view. Hovering redraws just the light outline layer on top, so the outline
  // keeps up with the pointer.
  const mainSvg = useMemo(
    () => (
      <svg
        ref={svgRef}
        className="atlas-map atlas-map--painted"
        viewBox={`0 ${VIEW_TOP} ${baseW} ${VIEW_H}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          // the click that ends a drag must not select or clear anything
          if (dragged.current) {
            dragged.current = false;
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={tr("Map of the known realms")}
        // Any click that does not land on a province (sea, margins, empty frame) clears the selection.
        onClick={() => onSelect(null)}
      >
        <defs>
          <pattern
            id="claim-hatch"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="12" className="claim-hatch__line" />
          </pattern>
        </defs>

        <g transform={`scale(${STRETCH_X} 1)`}>
          {/* The painted map with its feathered edges and the mist beside it, pre-rendered into
          one image (public/map/realm-base.webp) so drawing and panning the map needs no
          SVG filters or masks. Clicking outside the provinces clears the selection. */}
          <image
            href={BASE_SRC}
            x={BASE.x}
            y={BASE.y}
            width={BASE.w}
            height={BASE.h}
            preserveAspectRatio="none"
            onClick={() => onSelect(null)}
          />

          {/* Ownership on every province: a light wash in the owner's colour. Conquered land
          (held by someone other than the realm it is painted in) gets a stronger wash. */}
          {provinces.map((p) => (
            <path
              key={`owner-${p.id}`}
              d={PATHS[p.id]}
              className={`pmap-owner__wash ${p.ownerId !== PAINTED_OWNER[p.id] ? "pmap-owner__wash--conquered" : ""}`}
              style={{
                ["--realm" as string]: state.kingdoms[p.ownerId]?.color,
              }}
              pointerEvents="none"
            />
          ))}

          {/* Borders: one line on each shared edge (neighbouring outlines lie on top of each other),
          over a soft wide stroke that gives the glow without a filter. */}
          {provinces.map((p) => (
            <path
              key={`glow-${p.id}`}
              d={PATHS[p.id]}
              className="pmap-owner__glow"
              style={{
                ["--realm" as string]: state.kingdoms[p.ownerId]?.color,
              }}
              pointerEvents="none"
            />
          ))}
          {provinces.map((p) => (
            <path
              key={`band-${p.id}`}
              d={PATHS[p.id]}
              className="pmap-owner__band"
              style={{
                ["--realm" as string]: state.kingdoms[p.ownerId]?.color,
              }}
              pointerEvents="none"
            />
          ))}

          {/* Ancestral claims: lands that were Ardenhal's but are held by others */}
          {provinces
            .filter(
              (p) =>
                p.historicalOwnerId === state.playerKingdomId &&
                p.ownerId !== state.playerKingdomId,
            )
            .map((p) => (
              <path
                key={`claim-${p.id}`}
                d={PATHS[p.id]}
                fill="url(#claim-hatch)"
                pointerEvents="none"
              />
            ))}

          {/* Interactive province shapes */}
          {provinces.map((p) => {
            const owner = state.kingdoms[p.ownerId];
            if (!owner) return null;
            const isSelected = p.id === selectedId;
            const classes = [
              "pmap-prov",
              isSelected && "pmap-prov--selected",
              neighborIds.has(p.id) && "pmap-prov--neighbor",
              targets &&
                (targets.has(p.id) ? "pmap-prov--target" : "pmap-prov--dim"),
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <path
                key={p.id}
                d={PATHS[p.id]}
                className={classes}
                tabIndex={0}
                role="button"
                aria-pressed={isSelected}
                aria-label={`${tr(p.name)}, ${tr(PROVINCE_TYPES[p.type].label)}, held by ${tr(owner.name)}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(isSelected ? null : p.id);
                }}
                onKeyDown={(e) => handleKey(e, p.id)}
                onMouseMove={(e) => onHover(p.id, e.clientX, e.clientY)}
                onMouseLeave={() => onHover(null)}
                onFocus={(e) => {
                  const r = (
                    e.target as SVGPathElement
                  ).getBoundingClientRect();
                  onHover(p.id, r.left + r.width / 2, r.top + r.height / 2);
                }}
                onBlur={() => onHover(null)}
              />
            );
          })}

          {/* Selection outline on top */}
          {selected && PATHS[selected.id] && (
            <>
              <path
                d={PATHS[selected.id]}
                className="pmap-outline__glow"
                pointerEvents="none"
              />
              <path
                d={PATHS[selected.id]}
                className="pmap-outline"
                pointerEvents="none"
              />
            </>
          )}

          {/* Realm shield beside each painted name plate */}
          {provinces.map((p) => {
            const at = PAINTED_PROVINCES[p.id]?.label;
            const owner = state.kingdoms[p.ownerId];
            if (!at || !owner) return null;
            const x = at[0] - (p.name.length * 7.6 + 4) - 17;
            return (
              <g
                key={`shield-${p.id}`}
                className="pmap-shield"
                transform={`translate(${x} ${at[1]})`}
                style={{ ["--realm" as string]: owner.color }}
                pointerEvents="none"
              >
                <title>{tr(owner.name)}</title>
                <path d="M-12 -15h24v12c0 8-5.5 13-12 16-6.5-3-12-8-12-16z" />
                <text y="3">{owner.shortName.charAt(0)}</text>
              </g>
            );
          })}

          {/* Sieges */}
          {state.sieges.map((s) => {
            const at = PAINTED_PROVINCES[s.provinceId]?.label;
            if (!at) return null;
            return (
              <g
                key={s.id}
                className="siege-marker pmap-siege"
                transform={`translate(${at[0]} ${at[1] - 46})`}
                pointerEvents="none"
              >
                <title>{tr("Under siege")}</title>
                <circle r="15" />
                <path d="M-7 -7 L7 7 M7 -7 L-7 7" />
              </g>
            );
          })}
        </g>
      </svg>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, selectedId, targetIds, onSelect, onHover],
  );
  const hoverPath =
    hoveredId && hoveredId !== selectedId ? PATHS[hoveredId] : undefined;

  return (
    <>
      {mainSvg}
      <svg
        ref={hoverRef}
        className="atlas-map__hover"
        viewBox={`0 ${VIEW_TOP} ${baseW} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      >
        {hoverPath && (
          <g transform={`scale(${STRETCH_X} 1)`}>
            <path d={hoverPath} className="pmap-hover" />
          </g>
        )}
      </svg>
      {view.zoom > 1.01 && (
        <button
          type="button"
          className="atlas-zoom-reset"
          onClick={() => setView(home)}
          title={tr("Show the whole map")}
        >
          ⤢ {Math.round(view.zoom * 100)}%
        </button>
      )}
    </>
  );
}
