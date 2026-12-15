import { SHIP_SPAWN_POSITION } from "@/config/ship";
import { FOG, WEATHER } from "@/config/weather";
import { MAP_DESTINATIONS, MAP_ROUTE_IDS, WORLD_MAP } from "@/config/worldMap";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { worldState } from "@/utils/worldState";
import { useEffect, useRef, useState } from "react";
import "./MapPanel.css";
import "./ProjectPanel.css";

// Mapa del mundo (HU12) con aspecto de pergamino pirata. Se abre con la tecla M (modo PANEL, activePanel "mapa").
// Todo el dibujo es SVG y CSS (sin imágenes). Es HTML fuera del Canvas, como los demás paneles (clase 6).
// El mapa sigue el diagrama: +Z arriba y +X a la derecha.
// Nombres en inglés: toPercent (a porcentaje), selected (seleccionado), heading (rumbo), MapIcon (ícono del mapa).
const SPAN = WORLD_MAP.extent * 2;
const LIMIT_RADIUS = (WORLD_MAP.limitRadius / SPAN) * 1000; // En unidades del viewBox (0 a 1000)
const INK = "#3b2712";

const MARKER_LAYOUT = {
  "sobre-mi": { x: 0, labelSide: "left" },
  habilidades: { x: 0, labelSide: "right" },
  experiencia: { x: 0, labelSide: "right" },
  proyectos: { x: -1.5, labelSide: "right" },
  redes: { x: 1.5, labelSide: "right" },
};

const CLIMATE_MARKERS = [
  ...WEATHER.storms.map((zone, index) => ({
    id: `rain-${index}`,
    kind: "rain",
    label: `LLUVIA TR - ZN ${index + 1}`,
    center: zone.center,
    offset: [
      [-48, -25],
      [-22, 0],
      [-50, -30],
    ][index] ?? [0, 0],
  })),
  ...FOG.zones.map((zone, index) => ({
    id: `fog-${index}`,
    kind: "fog",
    label: zone.name ?? `NEBLINA -ZN ${index + 1}`,
    center: zone.center,
    offset: [
      [0, 0],
      [0, 0],
      [22, 0],
    ][index] ?? [0, 0],
  })),
];

// Total de islas construidas, para el progreso "X de N" (HU37). total (total) puedes renombrarlo a tu gusto.
const BUILT_ISLANDS_TOTAL = MAP_DESTINATIONS.filter(
  (destination) => destination.kind === "island" && destination.built,
).length;

function toPercent(x, z) {
  return {
    left: ((x + WORLD_MAP.extent) / SPAN) * 100,
    top: ((WORLD_MAP.extent - z) / SPAN) * 100,
  };
}

function getRouteControlPoint(from, to, index) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const offset = Math.min(42, length * 0.15) * (index % 2 === 0 ? 1 : -1);

  return {
    x: (from.x + to.x) / 2 - (dy / length) * offset,
    y: (from.y + to.y) / 2 + (dx / length) * offset,
  };
}

function MapIcon({ kind }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  switch (kind) {
    case "lighthouse":
      return (
        <svg {...common}>
          <path d="M9 21 L10.5 9 H13.5 L15 21 Z M10 9 L12 4 L14 9 M7 21 H17" />
        </svg>
      );
    case "port":
      return (
        <svg {...common}>
          <circle cx="12" cy="5.5" r="2" />
          <path d="M12 7.5 V20 M7.5 12 H16.5 M5 14.5 C6 18.5 9 20 12 20 C15 20 18 18.5 19 14.5" />
        </svg>
      );
    case "bridge": // Sobre mí: el puente del modelo Baker and the Bridge
      return (
        <svg {...common}>
          <path d="M2.5 10.5 H21.5 M4.5 10.5 V19 M19.5 10.5 V19 M2.5 19 H21.5 M7.5 19 C7.5 12.8 16.5 12.8 16.5 19 M6.5 10.5 V7 M17.5 10.5 V7" />
        </svg>
      );
    case "mobile-home": // Habilidades: la casa móvil sobre su rueda dentada
      return (
        <svg {...common}>
          <path d="M3.5 11 L12 4.5 L20.5 11 M6 10 V15 H18 V10 M10.5 15 V12.5 H13.5 V15" />
          <circle cx="12" cy="19" r="2.2" />
          <path d="M12 15 V16.8 M7.5 19 H9.8 M14.2 19 H16.5" />
        </svg>
      );
    case "fortress": // Experiencia: la fortaleza con sus almenas
      return (
        <svg {...common}>
          <path d="M4 20 V7 H8 V10 H10 V7 H14 V10 H16 V7 H20 V20 Z M10.5 20 V16.5 A1.5 1.5 0 0 1 13.5 16.5 V20" />
        </svg>
      );

    case "portal":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      );
    case "volcano":
      return (
        <svg {...common}>
          <path d="M3 20 9 9l3 4 3-7 6 14H3Z" />
          <path d="m11 7 1.5-3L14 7M8 17h2m4 0h2" />
        </svg>
      );
    case "mystery":
      return (
        <svg {...common}>
          <path d="M9 9 a3 3 0 1 1 4.5 2.6 C12.5 12.2 12 13 12 14.5 M12 18 v0.5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M3 18 Q12 8 21 18 Z M12 12 V6 M12 6 Q8 5 7 7 M12 6 Q16 5 17 7" />
        </svg>
      );
  }
}

// Fondo del pergamino: papel con ruido, bordes quemados, muro del mundo, rosa de los vientos, rutas y un monstruo marino.
function ParchmentBackground() {
  const routePoints = [
    toPercent(SHIP_SPAWN_POSITION[0], SHIP_SPAWN_POSITION[2]),
    ...MAP_ROUTE_IDS.map((id) => {
      const destination = MAP_DESTINATIONS.find((item) => item.id === id);
      return toPercent(destination.x, destination.z);
    }),
  ].map((point) => ({ x: point.left * 10, y: point.top * 10 }));
  const routePath = routePoints.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;

    const control = getRouteControlPoint(
      routePoints[index - 1],
      point,
      index - 1,
    );
    return `${path} Q ${control.x} ${control.y} ${point.x} ${point.y}`;
  }, "");

  return (
    <svg
      className="mp-bg"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="mp-burn" cx="50%" cy="50%" r="72%">
          <stop offset="60%" stopColor="#dcc48f" />
          <stop offset="88%" stopColor="#b88e52" />
          <stop offset="100%" stopColor="#5b3a17" />
        </radialGradient>
        <filter id="mp-paper" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves="4"
            seed="7"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.45  0 0 0 0 0.32  0 0 0 0 0.15  0 0 0 0.5 0"
          />
        </filter>
        <marker
          id="mp-route-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 Z" fill="#f4d94e" />
        </marker>
      </defs>
      <rect width="1000" height="1000" fill="url(#mp-burn)" />
      <rect width="1000" height="1000" filter="url(#mp-paper)" opacity="0.6" />

      <circle
        cx="500"
        cy="500"
        r={LIMIT_RADIUS}
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeDasharray="12 9"
        opacity="0.65"
      />
      <circle
        cx="500"
        cy="500"
        r={LIMIT_RADIUS * 0.66}
        fill="none"
        stroke={INK}
        strokeWidth="1"
        strokeDasharray="2 10"
        opacity="0.3"
      />
      <circle
        cx="500"
        cy="500"
        r={LIMIT_RADIUS * 0.33}
        fill="none"
        stroke={INK}
        strokeWidth="1"
        strokeDasharray="2 10"
        opacity="0.3"
      />

      {CLIMATE_MARKERS.map((marker) => {
        const [x, z] = marker.center;
        const point = toPercent(x, z);
        const [offsetX, offsetY] = marker.offset;
        const isRain = marker.kind === "rain";
        const color = isRain ? "#54d8ff" : "#c2a2ff";
        const background = isRain ? "#164765" : "#493766";

        return (
          <g
            key={marker.id}
            transform={`translate(${point.left * 10 + offsetX} ${point.top * 10 + offsetY})`}
            color={color}
          >
            <title>{marker.label}</title>
            <circle r="18" fill={background} stroke={color} strokeWidth="3" />
            <g
              transform="translate(-12 -12)"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {isRain ? (
                <>
                  <path d="M5 14h12a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 7 7a3.5 3.5 0 0 0-2 7Z" />
                  <path d="m8 17-1 2m6-2-1 2m6-2-1 2" />
                </>
              ) : (
                <>
                  <path d="M5 12a4 4 0 0 1 .8-7.9A5 5 0 0 1 17 7a3 3 0 0 1 0 5H5Z" />
                  <path d="M3 16h18M6 20h12" />
                </>
              )}
            </g>
          </g>
        );
      })}

      <path
        d={routePath}
        fill="none"
        stroke="#f4d94e"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="10 9"
        markerMid="url(#mp-route-arrow)"
        markerEnd="url(#mp-route-arrow)"
        opacity="0.75"
      />

      <g transform="translate(870 140)" fill={INK} opacity="0.85">
        <path d="M0 -70 L10 -10 L70 0 L10 10 L0 70 L-10 10 L-70 0 L-10 -10 Z" />
        <path
          transform="rotate(45) scale(0.6)"
          d="M0 -70 L10 -10 L70 0 L10 10 L0 70 L-10 10 L-70 0 L-10 -10 Z"
          opacity="0.7"
        />
        <circle r="24" fill="none" stroke={INK} strokeWidth="2" />
        <text
          y="-82"
          textAnchor="middle"
          fontSize="26"
          fontFamily="Pirata One, Georgia, serif"
        >
          N
        </text>
      </g>

      <g
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
      >
        <path d="M110 890 q20 -45 40 0 t40 0 t40 0 t40 0" />
        <path d="M270 890 q8 -28 24 -22 l10 4" />
        <circle cx="299" cy="868" r="1.6" fill={INK} />
      </g>
    </svg>
  );
}

// Barcos en vivo (HU12): el tuyo (azul) y el enemigo (rojo). Se actualizan en cada fotograma escribiendo el estilo
// directo en el elemento, sin pasar por el estado de React, igual que el minimapa lee worldState.
// Nombres en inglés: LiveShips (barcos en vivo), clampPercent (limitar porcentaje), place (colocar), enemy (enemigo),
// arrow (flecha). Puedes renombrarlos a tu gusto.
const clampPercent = (value) => Math.min(98, Math.max(2, value));

function LiveShips() {
  const shipRef = useRef(null);
  const shipArrowRef = useRef(null);
  const enemyRef = useRef(null);
  const enemyArrowRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const place = (box, arrow, x, z, rotation) => {
      const point = toPercent(x, z);
      box.style.left = `${clampPercent(point.left)}%`;
      box.style.top = `${clampPercent(point.top)}%`;
      arrow.style.transform = `rotate(${(rotation * 180) / Math.PI}deg)`;
    };
    const update = () => {
      const ship = worldState.shipPosition;
      place(
        shipRef.current,
        shipArrowRef.current,
        ship.x,
        ship.z,
        Math.PI - (worldState.shipHeading || 0),
      );

      // El enemigo sale de worldState.contacts mientras exista; al hundirse se retira y su marcador se oculta.
      const enemy = worldState.contacts.find((contact) => contact.isEnemy);
      if (enemy) {
        const position = enemy.position ?? enemy;
        place(
          enemyRef.current,
          enemyArrowRef.current,
          position.x,
          position.z,
          Math.PI + (enemy.heading ?? 0),
        );
        enemyRef.current.style.display = "";
      } else {
        enemyRef.current.style.display = "none";
      }
      frame = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <div
        ref={enemyRef}
        className="mp-ship mp-ship--enemy"
        style={{ display: "none" }}
      >
        <svg
          ref={enemyArrowRef}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2 L19 21 L12 17 L5 21 Z" />
        </svg>
        <span className="mp-ship__tag">Enemigo</span>
      </div>
      <div ref={shipRef} className="mp-ship">
        <svg
          ref={shipArrowRef}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2 L19 21 L12 17 L5 21 Z" />
        </svg>
        <span className="mp-ship__tag">Tú</span>
      </div>
    </>
  );
}

export default function MapPanel() {
  const mode = useGameStore((s) => s.mode);
  const activePanel = useGameStore((s) => s.activePanel);
  const backToNavigation = useGameStore((s) => s.backToNavigation);
  const requestMapTravel = useGameStore((s) => s.requestMapTravel);
  const visitedIslands = useWorldStore((s) => s.visitedIslands); // islas visitadas (HU37)

  const ref = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const open = mode === MODES.PANEL && activePanel === "mapa";

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

    const selected = MAP_DESTINATIONS.find((d) => d.id === selectedId);
  return (
    <div className="mp-backdrop">
      <section
        ref={ref}
        className="mp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-title"
        tabIndex={-1}
        style={{ display: "contents" }}
      >
        <div className="mp-body">
          <div className="mp-left">
            <h2 id="map-title" className="mp-title">
              Carta de navegación
            </h2>

            <div className="mp-frame">
              <ParchmentBackground />

              {MAP_DESTINATIONS.map((destination) => {
                const point = toPercent(destination.x, destination.z);
                const layout = MARKER_LAYOUT[destination.id];
                const tone =
                  destination.kind === "vortex" || destination.kind === "portal"
                    ? ` mp-marker--${destination.kind}`
                    : ""; // tone (tono): da al vórtice y al portal su propio color
                const visited = visitedIslands.includes(destination.id); // visitada (HU37)
                return (
                  <button
                    key={destination.id}
                    type="button"
                    className={`mp-marker${tone}${destination.built ? "" : " mp-marker--future"}${visited ? " mp-marker--visited" : ""}`}
                    data-map-id={destination.id}
                    data-label-side={layout?.labelSide}
                    style={{
                      left: `${point.left + (layout?.x ?? 0)}%`,
                      top: `${point.top}%`,
                    }}
                    aria-pressed={selectedId === destination.id}
                    aria-label={`${destination.name}${destination.built ? "" : " (aún sin descubrir)"}${visited ? " (visitada)" : ""}`}
                    onClick={() => setSelectedId(destination.id)}
                    onDoubleClick={() => {
                      if (!destination.travelable) return;
                      setSelectedId(null);
                      requestMapTravel(destination.id);
                    }}
                  >
                    <span className="mp-marker__icon">
                      <MapIcon kind={destination.icon} />
                    </span>
                    <span className="mp-marker__label">{destination.label}</span>
                  </button>
                );
              })}

              <LiveShips />
            </div>

            <footer className="mp-footer">
              <p className="mp-hint">
                Islas exploradas: {visitedIslands.length} de {BUILT_ISLANDS_TOTAL}
              </p>
              <p className="mp-hint">Presiona M o ESC para cerrar</p>
              <button
                type="button"
                className="pp-close"
                onClick={() => {
                  setSelectedId(null);
                  backToNavigation();
                }}
              >
                Sigue Navegando
              </button>
            </footer>
          </div>

          <div className="mp-card" role="status">
            {selected ? (
              <>
                <h3>
                  {selected.built
                    ? selected.name
                    : `${selected.name} · aún sin descubrir`}
                </h3>
                <p>{selected.built ? selected.description : selected.riddle}</p>

                {selected.travelable && (
                  <button
                    type="button"
                    className="pp-close mp-travel-btn"
                    onClick={() => {
                      const id = selected.id;
                      setSelectedId(null);
                      requestMapTravel(id);
                    }}
                  >
                    Viajar a esta isla
                  </button>
                )}
              </>
            ) : (
              <p>Toca un marcador del mapa para ver de qué lugar se trata.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
