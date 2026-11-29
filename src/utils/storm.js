import { WEATHER } from "@/config/weather";
import * as THREE from "three";

// Intensidad de tormenta (de 0 a 1) en el punto (x, z) del mundo, en el instante time (segundos). Es una función pura.
// Cada celda se mueve en círculo, se activa y desactiva con el tiempo y es más fuerte en su centro.
// Nombres en inglés: inside (qué tan dentro de la celda), active (qué tan activa está).
export function getStormIntensity(x, z, time) {
  if (WEATHER.forceIntensity !== null) return WEATHER.forceIntensity;
  let strongest = 0;
  for (const storm of WEATHER.storms) {
    const angle = (time / storm.wanderPeriod) * Math.PI * 2 + storm.phase;
    const centerX = storm.center[0] + Math.cos(angle) * storm.wander;
    const centerZ = storm.center[1] + Math.sin(angle) * storm.wander;
    const distance = Math.hypot(x - centerX, z - centerZ);
    const inside = 1 - THREE.MathUtils.smoothstep(distance, storm.radius * 0.5, storm.radius);
    const active = THREE.MathUtils.smoothstep(
      Math.sin((time / storm.period) * Math.PI * 2 + storm.phase),
      -0.3,
      0.2,
    );
    strongest = Math.max(strongest, inside * active);
  }
  return strongest;
}