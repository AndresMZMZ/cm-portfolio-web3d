import { IMPACTS } from "@/config/impacts";
import { WEATHER } from "@/config/weather";
import { useBulletStore } from "@/store/useBulletStore";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

const SMOKE_GEOMETRY = new THREE.SphereGeometry(1, 8, 6);
const WIND_X = WEATHER.wind.direction[0];
const WIND_Z = WEATHER.wind.direction[1];

const PUFF_TRAIL = [
  { delay: 0.0, ox: 0.0, oy: 0.0, oz: 0.0 },
  { delay: 0.07, ox: 0.6, oy: 0.4, oz: 0.5 },
  { delay: 0.14, ox: -0.5, oy: 0.8, oz: -0.6 },
  { delay: 0.21, ox: 0.4, oy: 1.2, oz: -0.4 },
  { delay: 0.28, ox: -0.3, oy: 1.6, oz: 0.5 },
];

function SmokePuff({ puff }) {
  const age = useRef(0);
  const meshesRef = useRef([]);
  const materialsRef = useRef([]);
  const removeCannonSmoke = useBulletStore((state) => state.removeCannonSmoke);

  useFrame((_, delta) => {
    age.current += delta;
    const elapsed = age.current;
    if (elapsed >= IMPACTS.cannonSmokeDuration + 0.3) {
      removeCannonSmoke(puff.id);
      return;
    }

    PUFF_TRAIL.forEach((step, i) => {
      const mesh = meshesRef.current[i];
      const material = materialsRef.current[i];
      if (!mesh || !material) return;

      const puffElapsed = elapsed - step.delay;
      const progress = puffElapsed / IMPACTS.cannonSmokeDuration;
      mesh.visible = puffElapsed >= 0 && progress < 1;
      if (!mesh.visible) return;

      const fadeIn = Math.min(1, puffElapsed / 0.15);
      const windDrift = Math.pow(puffElapsed, 1.2) * 3.5;
      mesh.position.set(
        puff.position[0] + step.ox + WIND_X * windDrift,
        puff.position[1] + step.oy + puffElapsed * 80.0,
        puff.position[2] + step.oz + WIND_Z * windDrift,
      );
      mesh.scale.setScalar(1.3 + progress * 3.4);
      material.opacity =
        IMPACTS.cannonSmokeOpacity * fadeIn * Math.pow(1 - progress, 1.5);
    });
  });

  return (
    <>
      {PUFF_TRAIL.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshesRef.current[i] = el;
          }}
          geometry={SMOKE_GEOMETRY}
          frustumCulled={false}
          renderOrder={3}
          visible={false}
        >
          <meshBasicMaterial
            ref={(el) => {
              materialsRef.current[i] = el;
            }}
            color="#ffffff"
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

export default function CannonSmoke() {
  const puffs = useBulletStore((state) => state.cannonSmokePuffs);

  return puffs.map((puff) => <SmokePuff key={puff.id} puff={puff} />);
}
