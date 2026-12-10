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
    const startX = ax - zone.x;
    const startZ = az - zone.z;
    const startDistance = Math.hypot(startX, startZ);
    if (startDistance <= zone.radius) {
      const endDistance = Math.hypot(bx - zone.x, bz - zone.z);
      const movingOutward = startX * dx + startZ * dz >= 0;
      // Permite que un barco salga del margen de seguridad, pero no que avance hacia su centro.
      return endDistance > startDistance && movingOutward;
    }

    const t =
      lengthSq === 0
        ? 0
        : Math.min(1, Math.max(0, ((zone.x - ax) * dx + (zone.z - az) * dz) / lengthSq));
    return Math.hypot(ax + dx * t - zone.x, az + dz * t - zone.z) > zone.radius;
  });
}

export function isEnemyRouteSegmentFree(ax, az, bx, bz, ignoreVortex = false) {
  return segmentIsFree(ax, az, bx, bz, ignoreVortex);
}

function pickSafeLocalWaypoint(fromX, fromZ, targetX, targetZ, ignoreVortex) {
  const targetAngle = Math.atan2(targetZ - fromZ, targetX - fromX);
  const legLengths = [
    100,
    300,
    600,
    ENEMY_SHIP.minLeg,
    (ENEMY_SHIP.minLeg + ENEMY_SHIP.maxLeg) / 2,
    ENEMY_SHIP.maxLeg,
  ];
  let best = null;
  let bestDistance = Infinity;

  for (const length of legLengths) {
    for (let step = 0; step < 48; step++) {
      const angle = targetAngle + (step / 48) * Math.PI * 2;
      const x = fromX + Math.cos(angle) * length;
      const z = fromZ + Math.sin(angle) * length;
      if (
        !pointIsFree(x, z) ||
        !segmentIsFree(fromX, fromZ, x, z, ignoreVortex)
      ) {
        continue;
      }

      const distance =
        length + Math.hypot(targetX - x, targetZ - z);
      if (distance < bestDistance) {
        best = { x, z };
        bestDistance = distance;
      }
    }
  }

  return best;
}

export function pickDetourWaypoint(
  fromX,
  fromZ,
  targetX,
  targetZ,
  ignoreVortex = false,
) {
  const directDistance = Math.hypot(targetX - fromX, targetZ - fromZ);
  const clearance = Math.max(150, ENEMY_SHIP.speed * 2);
  let best = null;
  let bestDistance = Infinity;

  for (const zone of ENEMY_AVOID_ZONES) {
    if (
      ignoreVortex &&
      zone.x === VORTEX_CONFIG.entryXZ[0] &&
      zone.z === VORTEX_CONFIG.entryXZ[1]
    ) {
      continue;
    }

    const radius = zone.radius + clearance;
    for (let step = 0; step < 24; step++) {
      const angle = (step / 24) * Math.PI * 2;
      const x = zone.x + Math.cos(angle) * radius;
      const z = zone.z + Math.sin(angle) * radius;
      const targetDistance = Math.hypot(targetX - x, targetZ - z);

      if (
        targetDistance >= directDistance ||
        !pointIsFree(x, z) ||
        !segmentIsFree(fromX, fromZ, x, z, ignoreVortex)
      ) {
        continue;
      }

      const routeDistance =
        Math.hypot(x - fromX, z - fromZ) + targetDistance;
      if (routeDistance < bestDistance) {
        best = { x, z };
        bestDistance = routeDistance;
      }
    }
  }

  return (
    best ??
    pickSafeLocalWaypoint(
      fromX,
      fromZ,
      targetX,
      targetZ,
      ignoreVortex,
    )
  );
}

function findFreePoint() {
  if (pointIsFree(centerX, centerZ)) return { x: centerX, z: centerZ };

  for (let radius = 300; radius <= ENEMY_SHIP.limitRadius; radius += 300) {
    for (let step = 0; step < 48; step++) {
      const angle = (step / 48) * Math.PI * 2;
      const x = centerX + Math.cos(angle) * radius;
      const z = centerZ + Math.sin(angle) * radius;
      if (pointIsFree(x, z)) return { x, z };
    }
  }

  return null;
}

export function pickRandomPoint(playerX, playerZ, minPlayerDistance = 0) {
  for (let attempt = 0; attempt < 120; attempt++) {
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
  return findFreePoint();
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
  return pickRandomPoint(playerX, playerZ, min) ?? findFreePoint();
}

// approach = true: busca al jugador o un desvío; false: elige un punto aleatorio libre.
export function pickWaypoint(fromX, fromZ, approach, playerX, playerZ) {
  if (approach) {
    if (pointIsFree(playerX, playerZ) && segmentIsFree(fromX, fromZ, playerX, playerZ)) {
      return { x: playerX, z: playerZ };
    }
    return pickDetourWaypoint(fromX, fromZ, playerX, playerZ);
  }
  for (let attempt = 0; attempt < ENEMY_SHIP.candidates; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const length =
      ENEMY_SHIP.minLeg + Math.random() * (ENEMY_SHIP.maxLeg - ENEMY_SHIP.minLeg);
    const x = fromX + Math.cos(angle) * length;
    const z = fromZ + Math.sin(angle) * length;
    if (pointIsFree(x, z) && segmentIsFree(fromX, fromZ, x, z)) return { x, z };
  }
  const destination = pickRandomPoint(fromX, fromZ, ENEMY_SHIP.minLeg);
  return destination
    ? pickDetourWaypoint(fromX, fromZ, destination.x, destination.z)
    : null;
}

export function pickWaypointToVortex(fromX, fromZ) {
  const [targetX, targetZ] = VORTEX_CONFIG.entryXZ;
  if (segmentIsFree(fromX, fromZ, targetX, targetZ, true)) {
    return { x: targetX, z: targetZ, vortex: true };
  }

  const detour = pickDetourWaypoint(
    fromX,
    fromZ,
    targetX,
    targetZ,
    true,
  );
  return detour ? { ...detour, vortex: false } : null;
}