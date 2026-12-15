import { ISLANDS } from "@/config/islands";
import { VOLCANO } from "@/config/volcano";
import { VORTEX_CONFIG } from "@/config/vortex";

// Barco enemigo (HU49). Puedes renombrar estas constantes a tu gusto.
// Nombres en inglés: ENEMY_SHIP (barco enemigo), maxHealth (vida máxima), damagePerHit (daño por impacto),
// speed (velocidad), turnSpeed (velocidad de giro), waypoint (punto de ruta), wreck (restos del naufragio),
// approach (acercamiento), clearance (margen libre), respawn (reaparecer), sink (hundir).
export const ENEMY_SHIP = {
  maxHealth: 100, // Vida total; con 12 de daño caen en 9 impactos
  damagePerHit: 12, // Daño de cada bala
  speed: 90, // Velocidad de crucero (el barco del jugador usa 300)
  turnSpeed: 0.5, // Radianes por segundo
  turnSlowdown: 0.6, // Cuánto frena al girar fuerte (0 nada, 1 casi se detiene)
  modelYawOffset: Math.PI / 2, // Debe ser igual a MODEL_YAW_OFFSET de Ship.jsx

  // Colores: la madera multiplica la textura original y se suma un poco de brillo propio para que no quede muy oscura.
  woodMaterials: ["mat_5", "mat_6", "mat_8", "mat_9", "mat_17"],
  woodColor: "#c0553a",
  woodEmissiveIntensity: 0.14,
  sailMaterials: ["mat_25"], // Se les quita la textura negra y se pintan de color liso
  sailColor: "#f4efe3",
  minimapColor: "#ff3b3b",

  // Ruta
  limitRadius: 10500, // Margen de seguridad respecto al límite navegable de 11000
  arrivalRadius: 120, // Distancia a la que se considera que llegó al punto de ruta
  minLeg: 700, // Tramo mínimo hasta el siguiente punto
  maxLeg: 2200, // Tramo máximo
  candidates: 24, // Intentos para encontrar un punto libre
  islandClearance: 600, // Margen alrededor del centro de cada isla (súbelo si roza alguna)
  vortexClearance: 1000,
  portalClearance: 400,
  approachCooldown: 40, // Segundos entre una pasada hacia el jugador y la siguiente
  approachMaxDistance: 3500, // Solo intenta acercarse si el jugador está más cerca que esto
  approachRetarget: 6, // Cada cuántos segundos corrige el rumbo hacia el jugador
  approachCloseRadius: 450, // Al llegar a esta distancia termina la pasada y sigue su ruta
  attackRange: 720,
  attackCooldown: 7,
  attackAimTolerance: 0.48,
  vortexVisitLegs: [2, 4], // Tramos de patrulla antes de navegar al vórtice
  portalExitBoostDuration: 2.2,

  // Aparición
  firstSpawnDistance: [1200, 2200], // Primera aparición cerca del jugador, para que lo encuentre
  respawnDelay: 15, // Segundos después de hundirse hasta que aparece otro
  respawnMinDistance: 1500, // Distancia mínima al jugador al reaparecer

  // Hundimiento y restos
  sinkDuration: 6, // Segundos que tarda en hundirse hasta quedar semi-sumergido
  wreckDepth: 12, // Cuánto baja el casco respecto a su flotación normal
  wreckPitch: -0.12, // Cabeceo del casco (negativo = proa abajo)
  wreckRoll: 0.35, // Escora lateral en radianes
  wreckDuration: 60, // Segundos que flotan los restos
  finalSinkDuration: 6, // Segundos del hundimiento final
  finalSinkDepth: 90,
  wreckHiddenMaterials: ["mat_25"], // Las velas desaparecen en los restos
  wreckFireDuration: 35,
  wreckFireIntensity: 1.4,
  explosionScale: 3, // Bola de fuego amplia y visible sobre el casco
  explosionHeight: 34, // Mantiene la bola completa por encima del oleaje
};

// Zonas circulares por donde la ruta no debe pasar: islas, vórtice y portal.
export const ENEMY_AVOID_ZONES = [
  ...ISLANDS.map((island) => ({
    x: island.position[0],
    z: island.position[2],
    radius: ENEMY_SHIP.islandClearance,
  })),
  { x: VOLCANO.position[0], z: VOLCANO.position[2], radius: VOLCANO.avoidRadius },
  {
    x: VORTEX_CONFIG.entryXZ[0],
    z: VORTEX_CONFIG.entryXZ[1],
    radius: ENEMY_SHIP.vortexClearance,
  },
  {
    x: VORTEX_CONFIG.portalXZ[0],
    z: VORTEX_CONFIG.portalXZ[1],
    radius: ENEMY_SHIP.portalClearance,
  },
];