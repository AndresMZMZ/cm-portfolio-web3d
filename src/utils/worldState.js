import { DAY_CYCLE } from "@/config/dayCycle";
import { SHIP_SPAWN_HEADING, SHIP_SPAWN_POSITION } from "@/config/ship";
import { createDayState, getDayState } from "@/utils/dayCycle";
import { createStormCells } from "@/utils/storm";
import * as THREE from "three";

// Estado compartido del mundo (HU20). Es un objeto mutable a propósito: WorldClock lo escribe en cada frame
// y los demás componentes lo leen dentro de useFrame, sin re-renderizar React 60 veces por segundo.
// Los pasos siguientes agregarán aquí el faro, el clima y los destellos.
// Nombres en inglés: worldState (estado del mundo), time (hora del ciclo, de 0 a 1), day (paleta del momento).
export const worldState = {
  time: DAY_CYCLE.startTime,
  day: getDayState(DAY_CYCLE.startTime, createDayState()),
  sunDirection: new THREE.Vector3(1, 0, 0), // Vector unitario hacia el sol; WorldClock lo recalcula en cada frame y la luna usa el opuesto
  cells: createStormCells(), // Zonas de tormenta del frame actual (las actualiza WorldClock)
  storm: 0, // Intensidad de tormenta en la posición del barco, de 0 a 1 (0 si el clima está desactivado)
  fog: 0, // Intensidad de la neblina en la posición del barco, de 0 a 1 (HU22); la escribe MysteryFog y la lee Atmosphere
  shipPosition: new THREE.Vector3(...SHIP_SPAWN_POSITION), // Posición inicial del barco; la leen lluvia, salpicaduras y ráfagas
  shipHeading: SHIP_SPAWN_HEADING, // Rumbo inicial; WorldClock lo actualiza y Minimap lo lee
  shipSpeed: 0, // Velocidad con signo del barco; WorldClock la actualiza y BowWave la usa
  contacts: [], // Embarcaciones externas para mostrar en el radar (HU11, escenario 4)
  flash: 0, // Destello de rayo actual, de 0 a 1; Lightning lo escribe y Atmosphere lo lee
  lightningPosition: new THREE.Vector3(), // Posición del rayo más reciente; la nube la usa para iluminarse localmente
  lightningIntensity: 0, // Intensidad localizada del destello en la nube
  barrierImpact: {
    version: 0,
    position: new THREE.Vector3(),
  },
  cameraSnapVersion: 0, // Cambia al teletransportarse para recolocar la cámara de seguimiento al instante
  teleportPhase: "idle", // Fase activa del teletransporte, leída por la cámara cinematográfica
  vortexTimeScale: 1, // Factor de tiempo visual del vórtice, reducido durante la succión
  portalTimeScale: 1, // Factor de tiempo del núcleo del portal durante la expulsión
};