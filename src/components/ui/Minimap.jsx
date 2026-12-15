import { ISLANDS } from "@/config/islands";
import { MINIMAP } from "@/config/minimap";
import { VOLCANO } from "@/config/volcano";
import { VORTEX_CONFIG } from "@/config/vortex";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { createFogOfWar } from "@/utils/fogOfWar";
import { drawMinimapIcon } from "@/utils/minimapIcons";
import { worldState } from "@/utils/worldState";
import { useEffect, useRef } from "react";

// Minimapa circular (HU11): un canvas 2D en HTML, abajo a la izquierda, fuera del Canvas de R3F (clase 6: HTML sobre el canvas).
// Va con el norte arriba: el barco queda en el centro y su ícono gira según el rumbo, mientras el mundo se desplaza debajo.
// El norte del mapa es +Z y el este es +X. El rumbo 0 del barco apunta a -Z.
// Se dibuja con requestAnimationFrame, el mismo reloj en que se apoya el ciclo de render de R3F, y se detiene si no es visible.
// Nombres en inglés: SIDE (lado del canvas), CENTER (centro), RADIUS (radio), SCALE (escala), drawMinimap (dibujar el minimapa),
// visible (visible).
const SIDE = MINIMAP.size + MINIMAP.pad * 2; // Lado del canvas: el círculo más el espacio para el aro y la "N"
const CENTER = SIDE / 2;
const RADIUS = MINIMAP.size / 2; // Radio del círculo en píxeles
const SCALE = RADIUS / MINIMAP.viewRadius; // Píxeles por unidad del mundo
const VORTEX_MARKERS = [
  { position: VORTEX_CONFIG.entryXZ, icon: "vortex" },
  { position: VORTEX_CONFIG.portalXZ, icon: "portal" },
];

// Dibuja un fotograma. El canvas se escala por dpr, así que aquí se dibuja en píxeles CSS.
function drawMinimap(ctx, dpr, fog) {
  const { colors, gridStep, viewRadius, iconSize } = MINIMAP;
  const ship = worldState.shipPosition;
  const heading = worldState.shipHeading || 0; // 0 apunta hacia -Z; crece en sentido horario

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, SIDE, SIDE);

  ctx.save();
  // Todo lo que sigue se recorta al círculo del radar.
  ctx.beginPath();
  ctx.arc(CENTER, CENTER, RADIUS - 1.5, 0, Math.PI * 2);
  ctx.clip();

  // Mar: degradado radial, más claro en el centro.
  const sea = ctx.createRadialGradient(
    CENTER,
    CENTER,
    0,
    CENTER,
    CENTER,
    RADIUS,
  );
  sea.addColorStop(0, colors.seaCenter);
  sea.addColorStop(1, colors.seaEdge);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, SIDE, SIDE);

  // Z positivo se dibuja arriba; el giro mantiene la proa del barco arriba.
  // heading es el rumbo de brújula, así que el giro del mundo es heading - PI.
  ctx.save();
  ctx.translate(CENTER, CENTER);
  ctx.rotate(heading - Math.PI);

  // Cuadrícula del océano
  ctx.beginPath();
  const extent = viewRadius * 1.45;
  const firstX = Math.floor((ship.x - extent) / gridStep) * gridStep;
  for (let gx = firstX; gx <= ship.x + extent; gx += gridStep) {
    const x = (gx - ship.x) * SCALE;
    ctx.moveTo(x, -RADIUS * 1.45);
    ctx.lineTo(x, RADIUS * 1.45);
  }
  const firstZ = Math.floor((ship.z - extent) / gridStep) * gridStep;
  for (let gz = firstZ; gz <= ship.z + extent; gz += gridStep) {
    const y = -(gz - ship.z) * SCALE;
    ctx.moveTo(-RADIUS * 1.45, y);
    ctx.lineTo(RADIUS * 1.45, y);
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = colors.grid;
  ctx.stroke();

  // Islas: giran alrededor del barco según tu orientación, pero sus íconos se dibujan derechos
  const margin = iconSize.island / 2 / SCALE;
  for (const island of ISLANDS) {
    const dx = island.position[0] - ship.x;
    const dz = island.position[2] - ship.z;
    if (Math.hypot(dx, dz) > viewRadius + margin) continue;
    ctx.save();
    ctx.translate(dx * SCALE, -dz * SCALE);
    ctx.rotate(Math.PI - heading); // Mantiene el faro/ancla derechos al girar el mapa
    drawMinimapIcon(ctx, island.minimapIcon ?? "island", 0, 0, iconSize.island);
    ctx.restore();
  }
  // Vórtice y portal: coordenadas tomadas de VORTEX_CONFIG, con el mismo tamaño y estilo que las islas.
  for (const marker of VORTEX_MARKERS) {
    const dx = marker.position[0] - ship.x;
    const dz = marker.position[1] - ship.z;
    if (Math.hypot(dx, dz) > viewRadius + margin) continue;
    ctx.save();
    ctx.translate(dx * SCALE, -dz * SCALE);
    ctx.rotate(Math.PI - heading);
    drawMinimapIcon(ctx, marker.icon, 0, 0, iconSize.island);
    ctx.restore();
  }

  // Volcán central (La Fragua del Océano): punto de referencia visual en el radar
  {
    const dx = VOLCANO.position[0] - ship.x;
    const dz = VOLCANO.position[2] - ship.z;
    if (Math.hypot(dx, dz) <= viewRadius + margin) {
      ctx.save();
      ctx.translate(dx * SCALE, -dz * SCALE);
      ctx.rotate(Math.PI - heading);
      drawMinimapIcon(ctx, "volcano", 0, 0, iconSize.island * 1.15, "#ff6b35");
      ctx.restore();
    }
  }
  // Capa de niebla de guerra rotada junto con el mundo
  if (MINIMAP.fogEnabled && fog) {
    fog.revealAt(ship.x, ship.z);
    const topLeftX = (fog.left - ship.x) * SCALE;
    const topLeftY = (ship.z - fog.top) * SCALE;
    const worldPxSize = fog.span * SCALE;
    ctx.drawImage(fog.canvas, topLeftX, topLeftY, worldPxSize, worldPxSize);
  }

  // Contactos externos: cada uno puede definir posición, rumbo, ícono y color.
  for (const contact of worldState.contacts) {
    const position = contact.position ?? contact;
    const dx = position.x - ship.x;
    const dz = position.z - ship.z;
    if (Math.hypot(dx, dz) > viewRadius) continue;

    ctx.save();
    ctx.translate(dx * SCALE, -dz * SCALE);
    ctx.rotate(Math.PI + (contact.heading ?? 0));
    drawMinimapIcon(
      ctx,
      contact.icon ?? MINIMAP.contactIcon,
      0,
      0,
      iconSize.contact,
      contact.color ?? (contact.isEnemy ? colors.enemy : colors.contact),
    );
    ctx.restore();
  }

  ctx.restore();

  // Barco del jugador: fijo en el centro apuntando hacia adelante (arriba)
  drawMinimapIcon(ctx, "ship", CENTER, CENTER, iconSize.ship, colors.ship, 0);
  ctx.restore();

  // Aro dorado con sombra, fuera del recorte.
  ctx.beginPath();
  ctx.arc(CENTER, CENTER, RADIUS, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = colors.ringShadow;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = colors.ring;
  ctx.stroke();

  // Marcador dinámico del Norte ("N"): gira alrededor del aro señalando siempre hacia el Norte real
  const northAngle = Math.PI / 2 + heading;
  const northX = CENTER + Math.cos(northAngle) * RADIUS;
  const northY = CENTER + Math.sin(northAngle) * RADIUS;

  ctx.beginPath();
  ctx.arc(northX, northY, 10, 0, Math.PI * 2);
  ctx.fillStyle = colors.north;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = colors.outline;
  ctx.stroke();
  ctx.fillStyle = colors.northText;
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", northX, northY + 0.5);

  // Contador de islas exploradas (HU37): pastilla dorada en la parte baja del aro.
  // Nombres en inglés: visitedCount (cantidad visitada), pill (pastilla), pillWidth (ancho de la pastilla).
  // Puedes renombrarlos a tu gusto.
  const visitedCount = useWorldStore.getState().visitedIslands.length;
  const progressLabel = `${visitedCount}/${ISLANDS.length}`;
  ctx.font = "bold 12px sans-serif";
  const pillWidth = ctx.measureText(progressLabel).width + 18;
  ctx.beginPath();
  ctx.roundRect(
    CENTER - pillWidth / 2,
    CENTER + RADIUS - 10,
    pillWidth,
    20,
    10,
  );
  ctx.fillStyle = colors.north;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = colors.outline;
  ctx.stroke();
  ctx.fillStyle = colors.northText;
  ctx.fillText(progressLabel, CENTER, CENTER + RADIUS + 0.5);
}

export default function Minimap() {
  const mode = useGameStore((s) => s.mode);
  const explorationResetVersion = useWorldStore(
    (s) => s.explorationResetVersion,
  );
  const canvasRef = useRef(null);
  const fogRef = useRef(null);
  const fogResetVersionRef = useRef(explorationResetVersion);

  // Visible navegando y en combate; en la carga, la configuración y los paneles no se dibuja.
  const visible = mode === MODES.NAVIGATION || mode === MODES.COMBAT;

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    // Resolución interna según el dispositivo, con tope para no gastar de más en pantallas HiDPI.
    const dpr = Math.min(window.devicePixelRatio || 1, MINIMAP.maxDpr);
    canvas.width = Math.round(SIDE * dpr);
    canvas.height = Math.round(SIDE * dpr);
    if (
      !fogRef.current ||
      fogResetVersionRef.current !== explorationResetVersion
    ) {
      fogRef.current = createFogOfWar();
      fogResetVersionRef.current = explorationResetVersion;
    }
    const fog = fogRef.current;
    if (MINIMAP.fogEnabled) {
      const visitedIslands = new Set(useWorldStore.getState().visitedIslands);
      for (const island of ISLANDS) {
        if (visitedIslands.has(island.id)) {
          fog.revealAt(island.position[0], island.position[2]);
        }
      }
    }
    let frame = 0;
    const loop = () => {
      drawMinimap(ctx, dpr, fog);
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [explorationResetVersion, visible]);

  if (!visible) return null;

  // pointerEvents none: el minimapa no bloquea los clics sobre la escena (carteles, botones).
  // Posición: el círculo queda a MINIMAP.margin de las esquinas; el canvas sobresale pad píxeles por el espacio del aro y la "N".
  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Minimapa: tu barco, el norte y las islas cercanas"
      style={{
        position: "fixed",
        left: MINIMAP.margin - MINIMAP.pad,
        bottom: MINIMAP.margin - MINIMAP.pad,
        width: SIDE,
        height: SIDE,
        zIndex: 10,
        pointerEvents: "none",
      }}
    />
  );
}
