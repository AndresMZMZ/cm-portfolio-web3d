import { VOLCANO } from "@/config/volcano";
import { WEATHER } from "@/config/weather";
import { getSmokeTexture } from "@/utils/smokeTexture";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const PUFF_COUNT = 28;
const COLUMN_HEIGHT = 1800;
const WIND_DRIFT = 1100;
const RISE_RATE = 0.14;
const CRATER_Y = VOLCANO.modelY + VOLCANO.modelScale * 0.36;
const WIND_DIRECTION = new THREE.Vector2(...WEATHER.wind.direction).normalize();
const PUFFS = Array.from({ length: PUFF_COUNT }, (_, index) => ({
  offset: index / PUFF_COUNT,
  phase: index * 2.399,
  width: 0.82 + ((index * 17) % 7) * 0.06,
}));

export default function VolcanoSmoke() {
  const sprites = useRef([]);
  const materials = useMemo(
    () =>
      Array.from(
        { length: PUFF_COUNT },
        () =>
          new THREE.SpriteMaterial({
            map: getSmokeTexture(),
            color: "#454443",
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    [],
  );

  useEffect(
    () => () => materials.forEach((material) => material.dispose()),
    [materials],
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    sprites.current.forEach((sprite, index) => {
      if (!sprite) return;
      const puff = PUFFS[index];
      const progress = (time * RISE_RATE + puff.offset) % 1;
      const fadeIn = THREE.MathUtils.smoothstep(progress, 0, 0.08);
      const fadeOut = THREE.MathUtils.smoothstep(1 - progress, 0, 0.12);
      const sway = Math.sin(time * 0.7 + puff.phase) * (18 + progress * 110);
      const drift = progress * WIND_DRIFT;
      const size = (120 + progress * 260) * puff.width;

      sprite.visible = true;
      sprite.position.set(
        WIND_DIRECTION.x * drift - WIND_DIRECTION.y * sway,
        progress * COLUMN_HEIGHT,
        WIND_DIRECTION.y * drift + WIND_DIRECTION.x * sway,
      );
      sprite.scale.set(size * 1.15, size * 1.45, 1);
      materials[index].opacity =
        0.42 * fadeIn * fadeOut * (1 - progress * 0.28);
    });
  });

  return (
    <group position={[VOLCANO.position[0], CRATER_Y, VOLCANO.position[2]]}>
      {materials.map((material, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            sprites.current[index] = sprite;
          }}
          material={material}
          visible={false}
          frustumCulled={false}
          renderOrder={4}
        />
      ))}
    </group>
  );
}
