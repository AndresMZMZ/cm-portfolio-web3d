import { BULLET } from "@/config/bullets";
import { EXPLOSIONS } from "@/config/explosions";
import { WEATHER } from "@/config/weather";
import { useBulletStore } from "@/store/useBulletStore";
import { playAudioEffect } from "@/utils/audio";
import { sampleWave } from "@/utils/waves";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Explosión de un solo evento (HU16). Se crea con addExplosion(position, scale) en useBulletStore.
// Sin luces dinámicas: cambiar la cantidad de luces obliga a Three.js a recompilar los shaders.
// Nombres en inglés: Explosion (explosión), age (edad en segundos), fireball (bola de fuego), flash (destello),
// ring (anillo), debris (escombros), smoke (humo).
const SPHERE_GEOMETRY = new THREE.SphereGeometry(1, 12, 10);
const RING_GEOMETRY = new THREE.RingGeometry(0.85, 1, 40);
const DEBRIS_GEOMETRY = new THREE.TetrahedronGeometry(1, 0);
const SMOKE_GEOMETRY = new THREE.SphereGeometry(1, 8, 6);
const FIRE_START = new THREE.Color(EXPLOSIONS.fireballColor);
const FIRE_END = new THREE.Color(EXPLOSIONS.fireballEndColor);
const WIND_X = WEATHER.wind.direction[0];
const WIND_Z = WEATHER.wind.direction[1];

function randomValue(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function Explosion({ explosion }) {
  const age = useRef(0);
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const fireball = useRef();
  const flash = useRef();
  const ring = useRef();
  const debrisMeshes = useRef([]);
  const smokeMeshes = useRef([]);
  const removeExplosion = useBulletStore((state) => state.removeExplosion);

  const materials = useMemo(
    () => ({
      fireball: new THREE.MeshBasicMaterial({
        color: EXPLOSIONS.fireballColor,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      flash: new THREE.MeshBasicMaterial({
        color: EXPLOSIONS.flashColor,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      ring: new THREE.MeshBasicMaterial({
        color: EXPLOSIONS.ringColor,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      debris: new THREE.MeshBasicMaterial({ color: EXPLOSIONS.debrisColor }),
      smoke: Array.from(
        { length: EXPLOSIONS.smokePuffs },
        () =>
          new THREE.MeshBasicMaterial({
            color: EXPLOSIONS.smokeColor,
            transparent: true,
            depthWrite: false,
          }),
      ),
    }),
    [],
  );

  const debris = useMemo(
    () =>
      Array.from({ length: EXPLOSIONS.debrisCount }, (_, index) => {
        const angle = randomValue(explosion.id + index * 7) * Math.PI * 2;
        const speed = 0.4 + randomValue(explosion.id + index * 7 + 1) * 0.6;
        return {
          dirX: Math.cos(angle) * speed,
          dirZ: Math.sin(angle) * speed,
          up: 0.7 + randomValue(explosion.id + index * 7 + 2) * 0.5,
          spin: (randomValue(explosion.id + index * 7 + 3) - 0.5) * 12,
        };
      }),
    [explosion.id],
  );

  useEffect(() => {
    playAudioEffect(EXPLOSIONS.sound);
    return () => {
      materials.fireball.dispose();
      materials.flash.dispose();
      materials.ring.dispose();
      materials.debris.dispose();
      materials.smoke.forEach((material) => material.dispose());
    };
  }, [explosion.id, materials]);

  useFrame((state, delta) => {
    age.current += Math.min(delta, 0.1);
    const t = age.current;
    if (t >= EXPLOSIONS.duration) {
      removeExplosion(explosion.id);
      return;
    }
    const [x, y, z] = explosion.position;
    const radius = EXPLOSIONS.baseRadius * explosion.scale;
    const surface =
      BULLET.seaLevel +
      sampleWave(x, z, state.clock.elapsedTime, wave.current).height;

    if (fireball.current) {
      const progress = THREE.MathUtils.clamp(
        t / EXPLOSIONS.fireballDuration,
        0,
        1,
      );
      const grow = 1 - (1 - progress) ** 3;
      fireball.current.scale.setScalar(
        radius * EXPLOSIONS.fireballRadiusScale * (0.3 + 1.1 * grow),
      );
      fireball.current.visible =
        progress < 1 && y - fireball.current.scale.y > surface;
      fireball.current.material.opacity = 0.95 * (1 - progress) ** 1.5;
      fireball.current.material.color.copy(FIRE_START).lerp(FIRE_END, progress);
    }

    if (flash.current) {
      const progress = THREE.MathUtils.clamp(
        t / EXPLOSIONS.flashDuration,
        0,
        1,
      );
      flash.current.scale.setScalar(radius * (0.5 + 1.5 * progress));
      flash.current.visible =
        progress < 1 && y - flash.current.scale.y > surface;
      flash.current.material.opacity = 1 - progress;
    }

    if (ring.current) {
      const progress = THREE.MathUtils.clamp(t / EXPLOSIONS.ringDuration, 0, 1);
      ring.current.visible = progress < 1;
      ring.current.position.set(x, surface + 0.6, z);
      ring.current.scale.setScalar(radius * (1 + 3 * progress));
      ring.current.material.opacity = EXPLOSIONS.ringOpacity * (1 - progress);
    }

    debrisMeshes.current.forEach((mesh, index) => {
      const piece = debris[index];
      if (!mesh || !piece) return;
      const life = EXPLOSIONS.debrisLife;
      mesh.visible = t < life;
      if (!mesh.visible) return;
      const speed = radius * EXPLOSIONS.debrisSpeed;
      const gravity = radius * EXPLOSIONS.debrisGravity;
      mesh.position.set(
        x + piece.dirX * speed * t,
        y + piece.up * speed * t - 0.5 * gravity * t * t,
        z + piece.dirZ * speed * t,
      );
      mesh.rotation.set(piece.spin * t, piece.spin * t * 0.7, 0);
      mesh.scale.setScalar(radius * 0.18 * (1 - (t / life) * 0.4));
    });

    smokeMeshes.current.forEach((mesh, index) => {
      const material = mesh?.material;
      if (!mesh || !material) return;
      const puffTime = t - index * EXPLOSIONS.smokeStagger;
      const progress = puffTime / EXPLOSIONS.smokePuffLife;
      mesh.visible = puffTime >= 0 && progress < 1;
      if (!mesh.visible) return;
      const fadeIn = Math.min(1, puffTime / 0.2);
      const drift = puffTime ** 1.2 * radius * EXPLOSIONS.smokeDrift;
      mesh.position.set(
        x +
          (randomValue(explosion.id + index * 11) - 0.5) * radius * 0.5 +
          WIND_X * drift,
        y + puffTime * radius * EXPLOSIONS.smokeRiseSpeed,
        z +
          (randomValue(explosion.id + index * 11 + 1) - 0.5) * radius * 0.5 +
          WIND_Z * drift,
      );
      mesh.scale.setScalar(radius * (0.5 + progress * 1.1));
      const smokeSurface =
        BULLET.seaLevel +
        sampleWave(
          mesh.position.x,
          mesh.position.z,
          state.clock.elapsedTime,
          wave.current,
        ).height;
      mesh.visible =
        puffTime >= 0 &&
        progress < 1 &&
        mesh.position.y - mesh.scale.y > smokeSurface;
      material.opacity =
        EXPLOSIONS.smokeOpacity * fadeIn * (1 - progress) ** 1.5;
    });
  });

  return (
    <group>
      <mesh
        ref={fireball}
        geometry={SPHERE_GEOMETRY}
        material={materials.fireball}
        position={explosion.position}
      />
      <mesh
        ref={flash}
        geometry={SPHERE_GEOMETRY}
        material={materials.flash}
        position={explosion.position}
      />
      <mesh
        ref={ring}
        geometry={RING_GEOMETRY}
        material={materials.ring}
        rotation-x={-Math.PI / 2}
      />
      {debris.map((_, index) => (
        <mesh
          key={`debris-${index}`}
          ref={(mesh) => (debrisMeshes.current[index] = mesh)}
          geometry={DEBRIS_GEOMETRY}
          material={materials.debris}
        />
      ))}
      {materials.smoke.map((material, index) => (
        <mesh
          key={`smoke-${index}`}
          ref={(mesh) => (smokeMeshes.current[index] = mesh)}
          geometry={SMOKE_GEOMETRY}
          material={material}
        />
      ))}
    </group>
  );
}

export default function ExplosionEffects() {
  const explosions = useBulletStore((state) => state.explosions);
  return (
    <>
      {explosions.map((explosion) => (
        <Explosion key={explosion.id} explosion={explosion} />
      ))}
    </>
  );
}
