import { FOG } from "@/config/weather";
import { worldState } from "@/utils/worldState";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

// Neblina fija en zonas misteriosas (HU22). Crea una sola vez la niebla de la escena (THREE.FogExp2) con densidad 0
// y en cada fotograma solo cambia su densidad y su color: así los materiales no se recompilan al entrar o salir de una zona.
// Los shaders propios (vórtice, barrera, lluvia, etc.) no usan la niebla de la escena, por eso siguen viéndose.
// Nombres en inglés: MysteryFog (neblina misteriosa), strength (fuerza), target (objetivo), inner (borde interior).
// Puedes renombrarlos a tu gusto.
export default function MysteryFog() {
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const fog = new THREE.FogExp2(0xffffff, 0);
    scene.fog = fog;
    return () => {
      if (scene.fog === fog) scene.fog = null;
    };
  }, [scene]);

  useFrame((_, delta) => {
    const fog = scene.fog;
    if (!fog) return;

    // Fuerza objetivo: la mayor de todas las zonas, con borde suave (smoothstep) según la distancia del barco al centro.
    const { x, z } = worldState.shipPosition;
    let target = 0;
    for (const zone of FOG.zones) {
      const distance = Math.hypot(x - zone.center[0], z - zone.center[1]);
      const inner = zone.radius * (1 - FOG.edgeSoftness);
      const strength = 1 - THREE.MathUtils.smoothstep(distance, inner, zone.radius);
      if (strength > target) target = strength;
    }

    // Suaviza el cambio con el mismo método exponencial del resto del proyecto (independiente de los FPS).
    worldState.fog += (target - worldState.fog) * (1 - Math.exp(-FOG.damping * delta));
    if (worldState.fog < 0.0005) worldState.fog = 0;

    fog.density = FOG.maxDensity * worldState.fog;
    // El color acompaña la luz del cielo (seaSky cambia con la hora) y de noche se atenúa para no verse brillante.
    const { seaSky, seaLight } = worldState.day;
    fog.color.copy(seaSky).multiplyScalar(FOG.minBrightness + (1 - FOG.minBrightness) * seaLight);
  });

  return null;
}