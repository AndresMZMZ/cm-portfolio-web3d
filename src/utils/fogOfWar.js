import { MINIMAP } from "@/config/minimap";
import { WORLD } from "@/config/world";

// Niebla de guerra (HU11): canvas 2D fuera de pantalla que cubre todo el mapa navegable
// y borra círculos suaves de forma permanente a medida que el barco explora.
const SPAN = WORLD.bounds.right - WORLD.bounds.left; // 16000 unidades de ancho (-8000 a +8000)

export function createFogOfWar() {
  const size = MINIMAP.fogResolution;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Cubrimos todo el mundo con niebla oscura al iniciar la partida.
  ctx.fillStyle = MINIMAP.colors.fog;
  ctx.fillRect(0, 0, size, size);

  let lastX = Infinity;
  let lastZ = Infinity;

  // Convierte una coordenada del mundo [-8000..8000] a píxeles del canvas de niebla [0..size].
  const toFogCoord = (value) => ((value - WORLD.bounds.left) / SPAN) * size;

  const revealAt = (worldX, worldZ) => {
    // Solo actualiza el canvas si el barco avanzó al menos 40 unidades (cuida el rendimiento).
    if (Math.hypot(worldX - lastX, worldZ - lastZ) < 40) return;
    lastX = worldX;
    lastZ = worldZ;

    const fx = toFogCoord(worldX);
    const fz = toFogCoord(worldZ);
    const fr = (MINIMAP.revealRadius / SPAN) * size;

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const grad = ctx.createRadialGradient(fx, fz, fr * 0.45, fx, fz, fr);
    grad.addColorStop(0, "rgba(0, 0, 0, 1)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fz, fr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  return { canvas, revealAt, span: SPAN, left: WORLD.bounds.left, size };
}