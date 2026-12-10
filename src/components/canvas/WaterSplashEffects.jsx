import { BULLET } from "@/config/bullets";
import { SPLASHES } from "@/config/splashes";
import { useBulletStore } from "@/store/useBulletStore";
import { sampleWave } from "@/utils/waves";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Salpicadura de una bala que cae al agua (HU16). Se crea con addSplash(position) en useBulletStore.
// Secuencia: cavidad oscura, corona abierta, chorro central, gotas de agua y anillos concentricos.
// Nombres en inglés: WaterSplash (salpicadura de agua), crown (corona), jet (chorro), cavity (cavidad), ring (anillo).
const CROWN_PROFILE = [
  [0.55, 0],
  [0.7, 0.35],
  [0.9, 0.7],
  [1, 1],
  [0.94, 1],
  [0.8, 0.7],
  [0.62, 0.35],
  [0.48, 0],
].map(([radius, height]) => new THREE.Vector2(radius, height));
const CROWN_GEOMETRY = new THREE.LatheGeometry(CROWN_PROFILE, 24);
const JET_GEOMETRY = new THREE.ConeGeometry(1, 1, 10, 1, true).translate(
  0,
  0.5,
  0,
);
const CAVITY_GEOMETRY = new THREE.CircleGeometry(1, 24);
const RING_GEOMETRY = new THREE.RingGeometry(0.92, 1, 48);
const DROPLET_GEOMETRY = new THREE.SphereGeometry(1, 6, 4);
const MIN_SCALE = 0.001; // Evita escalas en cero, que producen matrices no invertibles

function randomValue(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function createWaterMaterial(color, side = THREE.FrontSide) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    side,
  });
}

function WaterSplash({ splash }) {
  const age = useRef(0);
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const crown = useRef();
  const jet = useRef();
  const cavity = useRef();
  const rings = useRef([]);
  const droplets = useRef([]);
  const removeSplash = useBulletStore((state) => state.removeSplash);

  const materials = useMemo(
    () => ({
      crown: createWaterMaterial(SPLASHES.crownColor, THREE.DoubleSide),
      jet: createWaterMaterial(SPLASHES.crownColor, THREE.DoubleSide),
      cavity: createWaterMaterial(SPLASHES.cavityColor),
      rings: Array.from({ length: SPLASHES.ringCount }, () =>
        createWaterMaterial(SPLASHES.ringColor, THREE.DoubleSide),
      ),
      droplet: new THREE.MeshBasicMaterial({ color: SPLASHES.dropletColor }),
    }),
    [],
  );

  const dropletPaths = useMemo(
    () =>
      Array.from({ length: SPLASHES.dropletCount }, (_, index) => {
        const angle = randomValue(splash.id + index * 7) * Math.PI * 2;
        const spread = 0.35 + randomValue(splash.id + index * 7 + 1) * 0.65;
        return {
          dirX: Math.cos(angle) * spread,
          dirZ: Math.sin(angle) * spread,
          up: 0.7 + randomValue(splash.id + index * 7 + 2) * 0.5,
        };
      }),
    [splash.id],
  );

  useEffect(
    () => () => {
      materials.crown.dispose();
      materials.jet.dispose();
      materials.cavity.dispose();
      materials.rings.forEach((material) => material.dispose());
      materials.droplet.dispose();
    },
    [materials],
  );

  useFrame((state, delta) => {
    age.current += Math.min(delta, 0.1);
    const t = age.current;
    if (t >= SPLASHES.duration) {
      removeSplash(splash.id);
      return;
    }
    const [x, , z] = splash.position;
    const surface =
      BULLET.seaLevel +
      sampleWave(x, z, state.clock.elapsedTime, wave.current).height;

    if (cavity.current) {
      const progress = THREE.MathUtils.clamp(t / SPLASHES.cavityDuration, 0, 1);
      cavity.current.visible = progress < 1;
      cavity.current.position.set(x, surface + 0.3, z);
      cavity.current.scale.setScalar(
        Math.max(
          MIN_SCALE,
          SPLASHES.cavityRadius * Math.sin(Math.PI * progress),
        ),
      );
      cavity.current.material.opacity =
        SPLASHES.cavityOpacity * (1 - progress * 0.5);
    }

    if (crown.current) {
      const progress = THREE.MathUtils.clamp(t / SPLASHES.crownDuration, 0, 1);
      const height = Math.sin(Math.PI * progress) ** 0.7;
      const radius = SPLASHES.crownRadius * (0.6 + 0.8 * progress);
      crown.current.visible = progress < 1;
      crown.current.position.set(x, surface, z);
      crown.current.scale.set(
        radius,
        Math.max(MIN_SCALE, SPLASHES.crownHeight * height),
        radius,
      );
      crown.current.material.opacity =
        SPLASHES.crownOpacity * (1 - progress) ** 1.2;
    }

    if (jet.current) {
      const progress = THREE.MathUtils.clamp(
        (t - SPLASHES.jetDelay) / SPLASHES.jetDuration,
        0,
        1,
      );
      const height = Math.sin(Math.PI * progress) ** 0.8;
      const radius = SPLASHES.jetRadius * (1 - 0.5 * progress);
      jet.current.visible = t > SPLASHES.jetDelay && progress < 1;
      jet.current.position.set(x, surface, z);
      jet.current.scale.set(
        radius,
        Math.max(MIN_SCALE, SPLASHES.jetHeight * height),
        radius,
      );
      jet.current.material.opacity = 0.6 * (1 - progress);
    }

    droplets.current.forEach((mesh, index) => {
      const path = dropletPaths[index];
      if (!mesh || !path) return;
      const y =
        surface +
        path.up * SPLASHES.dropletSpeed * t -
        0.5 * SPLASHES.dropletGravity * t * t;
      mesh.visible = t < SPLASHES.dropletLife && (y > surface || t < 0.1);
      if (!mesh.visible) return;
      mesh.position.set(
        x + path.dirX * SPLASHES.dropletSpeed * t,
        y,
        z + path.dirZ * SPLASHES.dropletSpeed * t,
      );
      mesh.scale.setScalar(
        SPLASHES.dropletSize * (1 - (t / SPLASHES.dropletLife) * 0.5),
      );
    });

    rings.current.forEach((mesh, index) => {
      const material = materials.rings[index];
      if (!mesh || !material) return;
      const progress = (t - index * SPLASHES.ringDelay) / SPLASHES.ringDuration;
      mesh.visible = progress >= 0 && progress < 1;
      if (!mesh.visible) return;
      const grow = 1 - (1 - progress) ** 2.2;
      mesh.position.set(x, surface + 0.4 + index * 0.02, z);
      mesh.scale.setScalar(
        SPLASHES.ringStartRadius +
          (SPLASHES.ringEndRadius - SPLASHES.ringStartRadius) * grow,
      );
      mesh.material.opacity =
        SPLASHES.ringOpacity * (1 - progress) ** 1.3 * (1 - index * 0.12);
    });
  });

  return (
    <group>
      <mesh
        ref={cavity}
        geometry={CAVITY_GEOMETRY}
        material={materials.cavity}
        rotation-x={-Math.PI / 2}
        frustumCulled={false}
        visible={false}
      />
      <mesh
        ref={crown}
        geometry={CROWN_GEOMETRY}
        material={materials.crown}
        frustumCulled={false}
        visible={false}
      />
      <mesh
        ref={jet}
        geometry={JET_GEOMETRY}
        material={materials.jet}
        frustumCulled={false}
        visible={false}
      />
      {dropletPaths.map((_, index) => (
        <mesh
          key={`droplet-${index}`}
          ref={(mesh) => (droplets.current[index] = mesh)}
          geometry={DROPLET_GEOMETRY}
          material={materials.droplet}
          frustumCulled={false}
          visible={false}
        />
      ))}
      {materials.rings.map((material, index) => (
        <mesh
          key={`ring-${index}`}
          ref={(mesh) => (rings.current[index] = mesh)}
          geometry={RING_GEOMETRY}
          material={material}
          rotation-x={-Math.PI / 2}
          frustumCulled={false}
          visible={false}
        />
      ))}
    </group>
  );
}

export default function WaterSplashEffects() {
  const splashes = useBulletStore((state) => state.splashes);
  return (
    <>
      {splashes.map((splash) => (
        <WaterSplash key={splash.id} splash={splash} />
      ))}
    </>
  );
}
