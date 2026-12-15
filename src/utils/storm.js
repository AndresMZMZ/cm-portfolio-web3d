import { WEATHER } from "@/config/weather";
import * as THREE from "three";

// Zonas de tormenta (HU20, ampliado en HT10). Cada zona es una "celda": un círculo {x, z, radius, active} sobre el mar.
// Se calculan una sola vez por frame (updateStormCells) y la lluvia, las salpicaduras, los rayos y el visualizador de depuración las leen.
// Nombres en inglés: cells (celdas), active (actividad de 0 a 1), edge (borde). Puedes renombrarlos a tu gusto.
const FORCE_RADIUS = 1e6; // Con forceIntensity la primera zona cubre todo el mundo

// Crea el arreglo de celdas, una por cada zona de WEATHER.storms (se crea una vez y se reutiliza en cada frame).
export function createStormCells() {
  return WEATHER.storms.map((storm) => ({
    name: storm.name,
    vortex: storm.vortex === true,
    x: storm.center[0],
    z: storm.center[1],
    radius: storm.radius,
    active: 0,
  }));
}

// Actualiza las celdas para el instante time (segundos): dónde está cada una y qué tan activa está. Si enabled es false, todas valen 0.
export function updateStormCells(cells, time, enabled = true) {
  for (let i = 0; i < WEATHER.storms.length; i++) {
    const storm = WEATHER.storms[i];
    const cell = cells[i];
    const angle = (time / storm.wanderPeriod) * Math.PI * 2 + storm.phase;
    cell.x = storm.center[0] + Math.cos(angle) * storm.wander;
    cell.z = storm.center[1] + Math.sin(angle) * storm.wander;
    cell.radius = storm.radius;
    if (!enabled) {
      cell.active = 0;
    } else if (storm.period <= 0) {
      cell.active = 1; // Siempre activa
    } else {
      cell.active = THREE.MathUtils.smoothstep(
        Math.sin((time / storm.period) * Math.PI * 2 + storm.phase),
        -0.3,
        0.2,
      );
    }
  }
  if (enabled && WEATHER.forceIntensity !== null) {
    // Prueba: una sola zona gigante, con la intensidad forzada
    cells[0].x = 0;
    cells[0].z = 0;
    cells[0].radius = FORCE_RADIUS;
    cells[0].active = WEATHER.forceIntensity;
  }
}

// Intensidad de lluvia (0 a 1) de una celda en el punto (x, z): máxima dentro de la zona y con un borde suave.
export function getCellIntensity(cell, x, z) {
  const distance = Math.hypot(x - cell.x, z - cell.z);
  const edgeStart = cell.radius * (1 - WEATHER.edgeSoftness);
  return cell.active * (1 - THREE.MathUtils.smoothstep(distance, edgeStart, cell.radius));
}

// Intensidad de tormenta (0 a 1) en el punto (x, z): la mayor de todas las celdas.
export function getStormIntensityAt(cells, x, z) {
  let strongest = 0;
  for (const cell of cells) {
    strongest = Math.max(strongest, getCellIntensity(cell, x, z));
  }
  return strongest;
}