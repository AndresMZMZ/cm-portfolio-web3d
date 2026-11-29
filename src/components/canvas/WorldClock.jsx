import { DAY_CYCLE } from "@/config/dayCycle";
import { SUN_AZIMUTH } from "@/config/environment";
import { MODES, useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import { getDayState } from "@/utils/dayCycle";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Reloj del mundo (HU20): avanza la hora del ciclo y calcula la paleta del momento. No dibuja nada.
// Nombres en inglés: step (avance por frame), remaining (lo que falta para la hora fija), advance (avance permitido).
export default function WorldClock() {
  useFrame((_, delta) => {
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
        // Dirección hacia el sol: el azimut sale de SUN_POSITION y la elevación del reloj.
    const elevation = THREE.MathUtils.degToRad(worldState.day.sunElevation);
    worldState.sunDirection.set(
      Math.cos(elevation) * Math.cos(SUN_AZIMUTH),
      Math.sin(elevation),
      Math.cos(elevation) * Math.sin(SUN_AZIMUTH),
    );
  });

  return null;
}