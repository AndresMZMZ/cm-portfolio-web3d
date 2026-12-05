import { ENEMY_AVOID_ZONES, ENEMY_SHIP } from "@/config/enemyShip";
import { WORLD } from "@/config/world";
import { VORTEX_CONFIG } from "@/config/vortex";

// Elige puntos de ruta para el barco enemigo sin entrar en islas, vórtice, portal ni fuera del límite.
// Nombres en inglés: pointIsFree (punto libre), segmentIsFree (tramo libre), pickWaypoint (elegir punto de ruta).
const centerX = (WORLD.bounds.left + WORLD.bounds.right) / 2;
const centerZ = (WORLD.bounds.back + WORLD.bounds.front) / 2;

function pointIsFree(x, z) {
  if (Math.hypot(x - centerX, z - centerZ) > ENEMY_SHIP.limitRadius) return false;
  return ENEMY_AVOID_ZONES.every(
    (zone) => Math.hypot(x - zone.x, z - zone.z) > zone.radius,
  );
}

// El tramo recto entre dos puntos no debe rozar ninguna zona prohibida (distancia de un punto a un segmento).
function segmentIsFree(ax, az, bx, bz, ignoreVortex = false) {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  return ENEMY_AVOID_ZONES.every((zone) => {
    if (
      ignoreVortex &&
      zone.x === VORTEX_CONFIG.entryXZ[0] &&
      zone.z === VORTEX_CONFIG.entryXZ[1]
    ) {
      return true;
    }
    const t =
      lengthSq === 0
        ? 0
        : Math.min(1, Math.max(0, ((zone.x - ax) * dx + (zone.z - az) * dz) / lengthSq));
    return Math.hypot(ax + dx * t - zone.x, az + dz * t - zone.z) > zone.radius;
  });
}

export function pickRandomPoint(playerX, playerZ, minPlayerDistance = 0) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = ENEMY_SHIP.limitRadius * Math.sqrt(Math.random());
    const x = centerX + Math.cos(angle) * radius;
    const z = centerZ + Math.sin(angle) * radius;
    if (
      pointIsFree(x, z) &&
      Math.hypot(x - playerX, z - playerZ) >= minPlayerDistance
    ) {
      return { x, z };
    }
  }
  return { x: centerX + ENEMY_SHIP.limitRadius * 0.5, z: centerZ };
}

// Primera aparición: cerca del jugador para que el enemigo se vea pronto.
export function pickNearbyPoint(playerX, playerZ) {
  const [min, max] = ENEMY_SHIP.firstSpawnDistance;
  for (let attempt = 0; attempt < 30; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = min + Math.random() * (max - min);
    const x = playerX + Math.cos(angle) * distance;
    const z = playerZ + Math.sin(angle) * distance;
    if (pointIsFree(x, z)) return { x, z };
  }
  return pickRandomPoint(playerX, playerZ, min);
}

// approach = true: apunta al jugador (devuelve null si el camino no está libre). false: punto aleatorio libre.
export function pickWaypoint(fromX, fromZ, approach, playerX, playerZ) {
  if (approach) {
    if (pointIsFree(playerX, playerZ) && segmentIsFree(fromX, fromZ, playerX, playerZ)) {
      return { x: playerX, z: playerZ };
    }
    return null;
  }
  for (let attempt = 0; attempt < ENEMY_SHIP.candidates; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const length =
      ENEMY_SHIP.minLeg + Math.random() * (ENEMY_SHIP.maxLeg - ENEMY_SHIP.minLeg);
    const x = fromX + Math.cos(angle) * length;
    const z = fromZ + Math.sin(angle) * length;
    if (pointIsFree(x, z) && segmentIsFree(fromX, fromZ, x, z)) return { x, z };
  }
  return pickRandomPoint(fromX, fromZ, ENEMY_SHIP.minLeg);
}

export function pickWaypointToVortex(fromX, fromZ) {
  const [targetX, targetZ] = VORTEX_CONFIG.entryXZ;
  if (segmentIsFree(fromX, fromZ, targetX, targetZ, true)) {
    return { x: targetX, z: targetZ, vortex: true };
  }

  const distanceToTarget = Math.hypot(targetX - fromX, targetZ - fromZ);
  let best = null;
  let bestDistance = distanceToTarget;
  for (let attempt = 0; attempt < ENEMY_SHIP.candidates * 2; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const length =
      ENEMY_SHIP.minLeg + Math.random() * (ENEMY_SHIP.maxLeg - ENEMY_SHIP.minLeg);
    const x = fromX + Math.cos(angle) * length;
    const z = fromZ + Math.sin(angle) * length;
    const targetDistance = Math.hypot(targetX - x, targetZ - z);
    if (
      targetDistance < bestDistance &&
      pointIsFree(x, z) &&
      segmentIsFree(fromX, fromZ, x, z, true)
    ) {
      best = { x, z, vortex: false };
      bestDistance = targetDistance;
    }
  }
  return best ?? { ...pickWaypoint(fromX, fromZ, false), vortex: false };
}