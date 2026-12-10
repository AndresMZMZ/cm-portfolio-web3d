import { EnemyHull } from "@/components/canvas/models/BarcoEnemigo";
import ShipFireEffect from "@/components/canvas/ShipFireEffect";
import { ENEMY_SHIP } from "@/config/enemyShip";
import { SHIP } from "@/config/ship";
import { useEnemyStore } from "@/store/useEnemyStore";
import { sampleWave } from "@/utils/waves";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

// Restos del barco enemigo: se hunde hasta quedar semi-sumergido, flota con el oleaje y al final se va al fondo.
// No tiene collider: las balas lo atraviesan. Nombres en inglés: wreck (restos), age (edad en segundos), ease (suavizado).
export default function EnemyWreck({ wreck }) {
  const groupRef = useRef();
  const tiltRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const age = useRef(0);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const tilt = tiltRef.current;
    if (!group || !tilt) return;
    age.current += Math.min(delta, 0.1);

    const sinkProgress = THREE.MathUtils.clamp(
      age.current / ENEMY_SHIP.sinkDuration,
      0,
      1,
    );
    const ease = 1 - (1 - sinkProgress) ** 3;
    const finalStart = ENEMY_SHIP.sinkDuration + ENEMY_SHIP.wreckDuration;
    const finalProgress = THREE.MathUtils.clamp(
      (age.current - finalStart) / ENEMY_SHIP.finalSinkDuration,
      0,
      1,
    );
    if (finalProgress >= 1) {
      useEnemyStore.getState().removeWreck(wreck.id);
      return;
    }

    const w = sampleWave(
      wreck.x,
      wreck.z,
      state.clock.elapsedTime,
      wave.current,
    );
    group.position.y =
      w.height -
      ENEMY_SHIP.wreckDepth * ease -
      ENEMY_SHIP.finalSinkDepth * finalProgress;
    tilt.rotation.x = ENEMY_SHIP.wreckPitch * ease;
    tilt.rotation.z = ENEMY_SHIP.wreckRoll * ease;
  });

  return (
    <group position={[wreck.x, 0, wreck.z]} rotation-y={wreck.yaw}>
      <group ref={groupRef}>
        <group ref={tiltRef}>
          <EnemyHull damaged waterline={SHIP.waterline} />
          <group
            rotation-y={ENEMY_SHIP.modelYawOffset}
            position-y={-SHIP.waterline}
          >
            <ShipFireEffect
              positions={wreck.fireHits}
              duration={ENEMY_SHIP.wreckFireDuration}
              intensity={ENEMY_SHIP.wreckFireIntensity}
            />
          </group>
        </group>
      </group>
    </group>
  );
}
