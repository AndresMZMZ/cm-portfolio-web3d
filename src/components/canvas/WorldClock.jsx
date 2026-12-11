import { DAY_CYCLE } from "@/config/dayCycle";
import { SUN_AZIMUTH } from "@/config/environment";
import { SHIP } from "@/config/ship";
import { WAKE } from "@/config/wake";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { getDayState } from "@/utils/dayCycle";
import { getStormIntensityAt, updateStormCells } from "@/utils/storm"
import { worldState } from "@/utils/worldState";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

// Reloj del mundo (HU20): avanza la hora del ciclo y calcula la paleta del momento. No dibuja nada.
// Nombres en inglés: step (avance por frame), remaining (lo que falta para la hora fija), advance (avance permitido).
export default function WorldClock() {
  const scene = useThree((state) => state.scene);
  const shipRef = useRef(null); // Barco, buscado por nombre una sola vez
  const shipQuat = useRef(new THREE.Quaternion());
  const shipForward = useRef(new THREE.Vector3());
  const spyglassNight = useRef(null);

  useFrame((state, delta) => {
    // Se limita delta para que al volver a la pestaña no se salte medio ciclo de golpe.
    const step = Math.min(delta, 0.1) / DAY_CYCLE.duration;
    const { cycleMode } = useWorldStore.getState();

    const { mode } = useGameStore.getState();
    const waiting = mode === MODES.INTRO || mode === MODES.SETTINGS; // Aún no empieza la navegación

    if (cycleMode === "auto" && !waiting) {
      worldState.time = (worldState.time + step) % 1;
    } else {
      // Día o noche fijos, o Automático antes de navegar: el reloj avanza (nunca retrocede) hasta la hora objetivo y se queda ahí.
      // En Automático esa hora es la inicial (la mañana), así que al volver desde Noche recorre el alba hasta amanecer.
      const target = cycleMode === "auto" ? DAY_CYCLE.startTime : DAY_CYCLE.fixedTimes[cycleMode];
      const remaining = (target - worldState.time + 1) % 1;
      const advance = step * DAY_CYCLE.fixedSpeed;
      worldState.time = remaining <= advance ? target : worldState.time + advance;
    }

    getDayState(worldState.time, worldState.day);
    const isNight = worldState.day.night >= 0.5;
    if (spyglassNight.current !== isNight) {
      document.documentElement.style.setProperty(
        "--spyglass-reticle-color",
        isNight ? "#ffb347" : "#101518",
      );
      spyglassNight.current = isNight;
    }

    // Dirección hacia el sol: el azimut sale de SUN_POSITION y la elevación del reloj.
    const elevation = THREE.MathUtils.degToRad(worldState.day.sunElevation);
    worldState.sunDirection.set(
      Math.cos(elevation) * Math.cos(SUN_AZIMUTH),
      Math.sin(elevation),
      Math.cos(elevation) * Math.sin(SUN_AZIMUTH),
    );
    // Posición del barco y tormenta que le toca. Con el clima desactivado la tormenta vale 0.
    if (!shipRef.current) shipRef.current = scene.getObjectByName("ship") ?? null;
    if (shipRef.current) {
      const previousX = worldState.shipPosition.x; // Posición del frame anterior, para medir el desplazamiento
      const previousZ = worldState.shipPosition.z;
      worldState.shipPosition.copy(shipRef.current.position);
      shipRef.current.getWorldQuaternion(shipQuat.current);
      shipForward.current.set(0, 0, -1).applyQuaternion(shipQuat.current);
      worldState.shipHeading = Math.atan2(shipForward.current.x, -shipForward.current.z);
            // Velocidad con signo (HU10): desplazamiento del frame proyectado sobre el rumbo (adelante = (sin h, -cos h)).
      // Si el barco choca con una isla el desplazamiento es casi 0 y la velocidad baja a 0.
      // Un teletransporte da una muestra absurda (mayor a SHIP.speed * limitFactor) y se ignora.
      if (delta > 0) {
        const alongHeading =
          (worldState.shipPosition.x - previousX) * Math.sin(worldState.shipHeading) -
          (worldState.shipPosition.z - previousZ) * Math.cos(worldState.shipHeading);
        const sample = alongHeading / delta;
        if (Math.abs(sample) <= SHIP.speed * WAKE.speed.limitFactor) {
          const currentSpeed = Number.isFinite(worldState.shipSpeed)
            ? worldState.shipSpeed
            : 0;
          worldState.shipSpeed = THREE.MathUtils.damp(
            currentSpeed,
            sample,
            WAKE.speed.smoothing,
            delta,
          );
        } else if (!Number.isFinite(sample)) {
          worldState.shipSpeed = 0;
        }
      }
    }
    // Zonas de tormenta de este frame; con el clima desactivado todas valen 0. La tormenta del barco sale de esas zonas.
    const { weatherEnabled } = useWorldStore.getState();
    updateStormCells(worldState.cells, state.clock.elapsedTime, weatherEnabled);
    worldState.storm = getStormIntensityAt(
      worldState.cells,
      worldState.shipPosition.x,
      worldState.shipPosition.z,
    );
  });

  return null;
}