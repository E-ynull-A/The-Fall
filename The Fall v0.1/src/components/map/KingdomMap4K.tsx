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
import type { Kingdom } from "../../types/kingdom";
import type { Province, ProvinceId } from "../../types/province";
import { PROVINCE_TYPES } from "../../data/provinces/provinceTypes";
import {
  MAP4K,
  MAP4K_PAINTED_OWNER,
  MAP4K_PROVINCE_LABELS,
  MAP4K_PROVINCE_SHAPES,
} from "../../data/provinces/mapGeometry4k";
import { kingdomCrest } from "../../data/kingdoms/heraldry";

interface KingdomMap4KProps {
  state: GameState;
  selectedId: ProvinceId | null;
  onSelect: (id: ProvinceId | null) => void;
  hoveredId: ProvinceId | null;
  /** Called with the province under the pointer (or focused), and the pointer position in client pixels. */
  onHover: (id: ProvinceId | null, clientX?: number, clientY?: number) => void;
  targetIds?: ProvinceId[] | null;
}

const W = MAP4K.width;
const H = MAP4K.height;

/** Zoom limits (1 = whole map). */
const MIN_ZOOM = 1;
const MAX_ZOOM = 2;

interface View {
  zoom: number;
  /** Centre of the visible area, in map units. */
  cx: number;
  cy: number;
}

/*
 * Name plate, cut from the user's label design: a parchment plaque with a double gold
 * frame and a pointed end with a gold stud, the holder's shield on the left and the live
 * name in a dark bold serif. The plaque is two images (a stretchable body and the end
 * cap); its soft shadow is baked into them, so the map needs no SVG filters.
 * All sizes are map units; P is the plaque height.
 */
const P = 30;
/** Map units per pixel of the plaque images (175.6 px plaque inside 210 px with shadow). */
const PX = P / 175.6;
const PLATE_IMG_H = 210 * PX;
const PLATE_IMG_Y = -P / 2 - 17.2 * PX;
const PLATE_END_W = 117 * PX;
const SHIELD_H = P * 1.48;
const SHIELD_W = SHIELD_H * (153 / 231);
const NAME_FONT = 17.2;
/** How far the plaque runs in under the shield, so its cut end never shows. */
const BODY_TUCK = 6;
const NAME_PAD_L = P * 0.3;
const NAME_PAD_R = P * 0.18;

/** Width of the name in map units, measured in the label font (estimated until fonts load). */
const nameWidths = new Map<string, number>();
let measureCtx: CanvasRenderingContext2D | null | undefined;
function nameWidth(name: string): number {
  const cached = nameWidths.get(name);
  if (cached !== undefined) return cached;
  if (measureCtx === undefined) measureCtx = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
  const loaded = typeof document !== "undefined" && document.fonts?.check?.(`700 100px "EB Garamond"`);
  if (!measureCtx || !loaded) return name.length * NAME_FONT * 0.48;
  measureCtx.font = `700 100px "EB Garamond", Georgia, serif`;
  const w = (measureCtx.measureText(name).width / 100) * NAME_FONT;
  nameWidths.set(name, w);
  return w;
}

/** A live name plate: the holder's shield, the parchment plaque and the province name. */
function NamePlate({
  province,
  owner,
  className,
}: {
  province: Province;
  owner: Kingdom;
  className: string;
}) {
  const at = MAP4K_PROVINCE_LABELS[province.id];
  if (!at) return null;
  const name = tr(province.name);
  const bodyW = NAME_PAD_L + nameWidth(name) + NAME_PAD_R + BODY_TUCK;
  const total = SHIELD_W + bodyW + PLATE_END_W;
  const left = -total / 2;
  const bodyX = left + SHIELD_W - BODY_TUCK;
  const crest = kingdomCrest(owner.id);
  return (
    <g
      className={className}
      transform={`translate(${at.x} ${at.y})`}
      style={{ ["--realm" as string]: owner.color }}
      pointerEvents="none"
    >
      <image className="map4k-label__plate" href="/map/plate-body.png" x={bodyX} y={PLATE_IMG_Y} width={bodyW + 0.5} height={PLATE_IMG_H} preserveAspectRatio="none" />
      <image className="map4k-label__plate" href="/map/plate-end.png" x={bodyX + bodyW} y={PLATE_IMG_Y} width={PLATE_END_W} height={PLATE_IMG_H} preserveAspectRatio="none" />
      <rect className="map4k-label__lit" x={bodyX + BODY_TUCK} y={-P / 2 + 3} width={bodyW - BODY_TUCK + PLATE_END_W * 0.55} height={P - 6} rx={2} />
      <text className="map4k-label__text" x={bodyX + BODY_TUCK + NAME_PAD_L} y={P * 0.16} fontSize={NAME_FONT}>
        {name}
      </text>
      <g className="map4k-label__shield" transform={`translate(${left + SHIELD_W / 2} ${-P * 0.045})`}>
        <title>{tr(owner.name)}</title>
        {crest ? (
          <image href={crest} x={-SHIELD_W / 2} y={-SHIELD_H / 2} width={SHIELD_W} height={SHIELD_H} preserveAspectRatio="xMidYMid meet" />
        ) : (
          <>
            <path d="M-13 -17h26v13c0 9-6 14-13 18-7-4-13-9-13-18z" />
            <text y={4}>{owner.shortName.charAt(0)}</text>
          </>
        )}
      </g>
    </g>
  );
}

/**
 * Interactive atlas over the 4K painted map. The artwork is shown as delivered; each
 * province is a transparent SVG shape traced on its painted area that handles hover,
 * selection and targeting. Names, owners, claims and sieges are read live from
 * GameState. Same props as KingdomMap, so MapPanel's contract is unchanged.
 */
export function KingdomMap4K({
  state,
  selectedId,
  onSelect,
  hoveredId,
  onHover,
  targetIds = null,
}: KingdomMap4KProps) {
  const targets = targetIds ? new Set(targetIds) : null;
  const provinces = Object.values(state.provinces).filter((p) => MAP4K_PROVINCE_SHAPES[p.id]);
  const selected = selectedId ? state.provinces[selectedId] : undefined;
  const neighborIds = new Set(targetIds ? [] : (selected?.neighbors ?? []));

  // ── Zoom and pan (CSS transform on the map layers, as in KingdomMap) ──
  const home: View = { zoom: 1, cx: W / 2, cy: H / 2 };
  const [view, setView] = useState<View>(home);
  const svgRef = useRef<SVGSVGElement>(null);
  const hoverRef = useRef<SVGSVGElement>(null);
  const baseRef = useRef<HTMLImageElement>(null);
  /** The view being shown right now (ahead of React state while dragging). */
  const live = useRef<View>(view);
  const [box, setBox] = useState({ w: 0, h: 0 });
  /** Plates are sized from the measured name, so redraw them once the label font is in. */
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const done = () => alive && setFontsReady(true);
    if (document.fonts?.load) document.fonts.load('700 100px "EB Garamond"').then(done, done);
    else done();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => setBox({ w: svg.clientWidth, h: svg.clientHeight });
    measure(); // size known from the first frame, not only after the first resize callback
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  /**
   * The latest measured size. The pointer handlers live inside the memoised SVG, so they
   * can be closures from an earlier render (made before the first measure, when the box
   * was still 0x0); reading the size through a ref keeps them correct. Without this the
   * first drag after loading moved the map by the wrong amount and left the painting
   * behind until something re-rendered the map (e.g. opening and closing the menu).
   */
  const boxRef = useRef(box);
  boxRef.current = box;
  /** Map units per screen pixel at zoom 1 (the painting is fitted with "meet"). */
  const unitsPerPx = () => Math.max(W / (boxRef.current.w || 1), H / (boxRef.current.h || 1));
  /**
   * Pan and zoom are a CSS transform on the two map layers, so moving the map never
   * re-renders the SVG; the browser only moves the already-painted image.
   */
  const layout = (v: View) => {
    const b = boxRef.current;
    const s = unitsPerPx();
    const ox = (b.w - W / s) / 2;
    const oy = (b.h - H / s) / 2;
    const tx = b.w / 2 - v.zoom * (ox + v.cx / s);
    const ty = b.h / 2 - v.zoom * (oy + v.cy / s);
    return { s, ox, oy, tx, ty };
  };
  const transformFor = (v: View) => {
    const { tx, ty } = layout(v);
    return `translate(${tx}px, ${ty}px) scale(${v.zoom})`;
  };
  /**
   * The painting is an <img> on its own GPU layer, laid out at up to MAX_ZOOM times its
   * fitted size and scaled down by the transform. The browser rasterises it once at full
   * detail and every zoom or pan step only moves/scales that texture. (Inside the SVG the
   * 4K image was re-resampled on every zoom step until something forced a cached raster,
   * which made the first zoom after loading the game crawl.)
   */
  const applyBase = (v: View) => {
    const img = baseRef.current;
    if (!img || !boxRef.current.w) return;
    const { s, ox, oy, tx, ty } = layout(v);
    const fitW = W / s;
    const k = Math.max(1, Math.min(MAX_ZOOM, 4096 / fitW));
    img.style.width = `${fitW * k}px`;
    img.style.height = `${(H / s) * k}px`;
    img.style.transform = `translate(${tx + v.zoom * ox}px, ${ty + v.zoom * oy}px) scale(${v.zoom / k})`;
  };
  const applyTransform = (v: View) => {
    const t = transformFor(v);
    if (svgRef.current) svgRef.current.style.transform = t;
    if (hoverRef.current) hoverRef.current.style.transform = t;
    applyBase(v);
  };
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
    const hw = W / zoom / 2;
    const hh = H / zoom / 2;
    return {
      zoom,
      cx: Math.min(W - hw, Math.max(hw, v.cx)),
      cy: Math.min(H - hh, Math.max(hh, v.cy)),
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
        const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * Math.exp(-e.deltaY * 0.0015)));
        const k = v.zoom / zoom;
        return clampView({ zoom, cx: at.x + (v.cx - at.x) * k, cy: at.y + (v.cy - at.y) * k });
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  });

  // Drag to pan when zoomed in. A drag never counts as a click.
  const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const frame = useRef(0);
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || live.current.zoom <= 1) return;
    drag.current = { x: e.clientX, y: e.clientY, cx: live.current.cx, cy: live.current.cy, moved: false };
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
    const scale = unitsPerPx() / live.current.zoom;
    live.current = clampView({ zoom: live.current.zoom, cx: d.cx - dx * scale, cy: d.cy - dy * scale });
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        applyTransform(live.current);
      });
    }
  };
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
  // the targets. Hovering redraws just the light layer on top.
  const mainSvg = useMemo(
    () => (
      <svg
        ref={svgRef}
        className="atlas-map atlas-map--painted map4k-map"
        viewBox={`0 0 ${W} ${H}`}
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
        onClick={() => onSelect(null)}
      >
        <defs>
          <pattern id="claim-hatch-4k" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="12" className="claim-hatch__line" />
          </pattern>
        </defs>


        {/* The realms are painted into the artwork. Land held by someone other than the
        realm it is painted in gets its holder's colour and border. */}
        {provinces
          .filter((p) => p.ownerId !== MAP4K_PAINTED_OWNER[p.id])
          .map((p) => (
            <g key={`conq-${p.id}`} style={{ ["--realm" as string]: state.kingdoms[p.ownerId]?.color }} pointerEvents="none">
              <path d={MAP4K_PROVINCE_SHAPES[p.id]} className="map4k-conquered" />
              <path d={MAP4K_PROVINCE_SHAPES[p.id]} className="pmap-owner__glow" />
              <path d={MAP4K_PROVINCE_SHAPES[p.id]} className="pmap-owner__band" />
            </g>
          ))}

        {/* Ancestral claims: lands that were the player's but are held by others */}
        {provinces
          .filter((p) => p.historicalOwnerId === state.playerKingdomId && p.ownerId !== state.playerKingdomId)
          .map((p) => (
            <path key={`claim-${p.id}`} d={MAP4K_PROVINCE_SHAPES[p.id]} fill="url(#claim-hatch-4k)" pointerEvents="none" />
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
            targets && (targets.has(p.id) ? "pmap-prov--target" : "pmap-prov--dim"),
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <path
              key={p.id}
              d={MAP4K_PROVINCE_SHAPES[p.id]}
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
                const r = (e.target as SVGPathElement).getBoundingClientRect();
                onHover(p.id, r.left + r.width / 2, r.top + r.height / 2);
              }}
              onBlur={() => onHover(null)}
            />
          );
        })}

        {/* Selection outline on top */}
        {selected && MAP4K_PROVINCE_SHAPES[selected.id] && (
          <>
            <path d={MAP4K_PROVINCE_SHAPES[selected.id]} className="pmap-outline__glow" pointerEvents="none" />
            <path d={MAP4K_PROVINCE_SHAPES[selected.id]} className="pmap-outline" pointerEvents="none" />
          </>
        )}

        {/* Live name plates (GameState names through tr(), holder's shield) */}
        {provinces.map((p) => {
          const owner = state.kingdoms[p.ownerId];
          if (!owner) return null;
          return (
            <NamePlate
              key={`label-${p.id}`}
              province={p}
              owner={owner}
              className={`map4k-label${p.id === selectedId ? " map4k-label--selected" : ""}${targets && !targets.has(p.id) ? " map4k-label--dim" : ""}`}
            />
          );
        })}

        {/* Sieges */}
        {state.sieges.map((s) => {
          const at = MAP4K_PROVINCE_LABELS[s.provinceId];
          if (!at) return null;
          return (
            <g key={s.id} className="siege-marker pmap-siege" transform={`translate(${at.x} ${at.y - 40})`} pointerEvents="none">
              <title>{tr("Under siege")}</title>
              <circle r="15" />
              <path d="M-7 -7 L7 7 M7 -7 L-7 7" />
            </g>
          );
        })}
      </svg>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, selectedId, targetIds, onSelect, onHover, fontsReady],
  );

  const hovered = hoveredId ? state.provinces[hoveredId] : undefined;
  const hoveredOwner = hovered ? state.kingdoms[hovered.ownerId] : undefined;
  const showHover = hovered && hoveredId !== selectedId && MAP4K_PROVINCE_SHAPES[hovered.id];

  return (
    <>
      {/* The 4K artwork, its outer sea feathered into the frame (pre-rendered, no filters
      or masks). It sits under the SVG; clicks on the sea reach the SVG and clear the
      selection. */}
      <img ref={baseRef} className="map4k-base" src={MAP4K.base} alt="" draggable={false} decoding="async" />
      {mainSvg}
      <svg ref={hoverRef} className="atlas-map__hover" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
        {showHover && <path d={MAP4K_PROVINCE_SHAPES[hovered.id]} className="pmap-hover" />}
        {hovered && hoveredOwner && (
          <NamePlate province={hovered} owner={hoveredOwner} className="map4k-label map4k-label--hovered" />
        )}
      </svg>
      {view.zoom > 1.01 && (
        <button type="button" className="atlas-zoom-reset" onClick={() => setView(home)} title={tr("Show the whole map")}>
          ⤢ {Math.round(view.zoom * 100)}%
        </button>
      )}
    </>
  );
}
