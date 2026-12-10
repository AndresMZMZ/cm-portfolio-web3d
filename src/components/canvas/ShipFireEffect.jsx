import { BULLET } from "@/config/bullets";
import { sampleWave } from "@/utils/waves";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

const FLAME_GEOMETRY = new THREE.ConeGeometry(1, 1, 7);
const SMOKE_GEOMETRY = new THREE.SphereGeometry(1, 8, 6);
const FLAME_SIZE = [8, 24, 8];

export default function ShipFireEffect({
  positions = [],
  intensity = 1,
  duration = Infinity,
}) {
  const age = useRef(0);
  const flames = useRef([]);
  const smoke = useRef([]);
  const flameMaterials = useRef([]);
  const smokeMaterials = useRef([]);
  const worldPosition = useRef(new THREE.Vector3());
  const worldScale = useRef(new THREE.Vector3());
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });

  useFrame((state, delta) => {
    age.current += delta;
    const remaining = THREE.MathUtils.clamp(1 - age.current / duration, 0, 1);
    positions.forEach(([x, y, z], index) => {
      const phase = age.current * 8 + index * 2;
      const flame = flames.current[index];
      const flameMaterial = flameMaterials.current[index];
      if (flame && flameMaterial) {
        flame.position.set(
          x,
          y + FLAME_SIZE[1] * 0.5 + 1 + Math.sin(phase) * 1.2,
          z,
        );
        flame.scale.set(
          FLAME_SIZE[0],
          FLAME_SIZE[1] + Math.sin(phase) * 4,
          FLAME_SIZE[2],
        );
        flame.updateWorldMatrix(true, false);
        flame.getWorldPosition(worldPosition.current);
        flame.getWorldScale(worldScale.current);
        const waterline =
          BULLET.seaLevel +
          sampleWave(
            worldPosition.current.x,
            worldPosition.current.z,
            state.clock.elapsedTime,
            wave.current,
          ).height;
        flame.visible =
          worldPosition.current.y - worldScale.current.y * 0.5 > waterline;
        flameMaterial.opacity = THREE.MathUtils.clamp(
          intensity * remaining * (0.72 + Math.sin(phase) * 0.12),
          0,
          1,
        );
      }

      const puff = smoke.current[index];
      const smokeMaterial = smokeMaterials.current[index];
      if (puff && smokeMaterial) {
        const drift = (age.current * 5 + index * 7) % 18;
        puff.position.set(x + Math.sin(phase) * 2, y + 3 + drift, z);
        puff.scale.setScalar(3 + drift * 0.32);
        puff.updateWorldMatrix(true, false);
        puff.getWorldPosition(worldPosition.current);
        puff.getWorldScale(worldScale.current);
        const waterline =
          BULLET.seaLevel +
          sampleWave(
            worldPosition.current.x,
            worldPosition.current.z,
            state.clock.elapsedTime,
            wave.current,
          ).height;
        puff.visible =
          worldPosition.current.y - worldScale.current.y > waterline;
        smokeMaterial.opacity =
          intensity * remaining * Math.max(0, 0.24 - drift / 100);
      }
    });
  });

  return (
    <group>
      {positions.map((_, index) => (
        <mesh
          key={`flame-${index}`}
          ref={(mesh) => {
            flames.current[index] = mesh;
          }}
          geometry={FLAME_GEOMETRY}
        >
          <meshBasicMaterial
            ref={(material) => {
              flameMaterials.current[index] = material;
            }}
            color="#ff6a12"
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      {positions.map((_, index) => (
        <mesh
          key={`smoke-${index}`}
          ref={(mesh) => {
            smoke.current[index] = mesh;
          }}
          geometry={SMOKE_GEOMETRY}
          renderOrder={3}
        >
          <meshBasicMaterial
            ref={(material) => {
              smokeMaterials.current[index] = material;
            }}
            color="#3b3632"
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
