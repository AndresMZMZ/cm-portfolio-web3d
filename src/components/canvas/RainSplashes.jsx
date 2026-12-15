import { BULLET } from "@/config/bullets";
import { WEATHER } from "@/config/weather";
import { VORTEX_CONFIG } from "@/config/vortex";
import { getStormIntensityAt } from "@/utils/storm";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const WALL_SLOPE_SAMPLE_DISTANCE = 2;
const RING_NORMAL = new THREE.Vector3(0, 0, 1);

function getVortexWallY(radius) {
  const { vortexWallProfile, vortexScale, seaLevel, oceanFloorY } =
    VORTEX_CONFIG;
  const localRadius = radius / vortexScale;
  if (localRadius >= vortexWallProfile[0][1]) return seaLevel;

  for (let i = 1; i < vortexWallProfile.length; i++) {
    const [shallowDepth, shallowRadius] = vortexWallProfile[i - 1];
    const [deepDepth, deepRadius] = vortexWallProfile[i];
    if (localRadius >= deepRadius) {
      const progress = THREE.MathUtils.clamp(
        (shallowRadius - localRadius) / (shallowRadius - deepRadius),
        0,
        1,
      );
      const depth = THREE.MathUtils.lerp(
        shallowDepth,
        deepDepth,
        progress,
      );
      return THREE.MathUtils.lerp(seaLevel, oceanFloorY, depth);
    }
  }

  return oceanFloorY;
}

function sampleVortexWall(radius) {
  const y = getVortexWallY(radius);
  const innerY = getVortexWallY(
    Math.max(radius - WALL_SLOPE_SAMPLE_DISTANCE, 0),
  );
  const outerY = getVortexWallY(radius + WALL_SLOPE_SAMPLE_DISTANCE);
  return {
    y,
    slope: (outerY - innerY) / (WALL_SLOPE_SAMPLE_DISTANCE * 2),
  };
}

// Salpicaduras de la lluvia (HU20): anillos que se expanden y se desvanecen sobre el agua cerca del barco.
// Se reutiliza un grupo fijo de anillos (pool): cuando uno termina, vuelve a nacer en otro punto si hay tormenta.
// Nombres en inglés: splashes (salpicaduras), age (edad), life (vida), progress (avance de la vida), tint (tono).
export default function RainSplashes() {
  const { count, radius, life, maxScale, color } = WEATHER.splashes;
  const meshRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 }); // Altura de la ola bajo cada anillo
  const wallNormal = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  // x, z: posición fija de cada anillo; age: segundos vividos (empiezan "muertos")
  const data = useMemo(
    () => ({
      x: new Float32Array(count),
      z: new Float32Array(count),
      age: new Float32Array(count).fill(life),
    }),
    [count, life],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tint = useMemo(() => new THREE.Color(), []);

  // Se crea el color por instancia desde el inicio para que el material no se recompile al empezar la lluvia.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const black = new THREE.Color(0, 0, 0);
    for (let i = 0; i < count; i++) mesh.setColorAt(i, black);
    mesh.instanceColor.needsUpdate = true;
  }, [count]);

  // oxlint-disable react/immutability -- La simulación actualiza buffers y objetos Three.js en cada frame.
  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    // Se dibuja solo si alguna zona de tormenta está activa
    const { cells } = worldState;
    let anyActive = false;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i].active > 0.01) anyActive = true;
    }
    mesh.visible = anyActive;
    if (!mesh.visible) return;

    const { shipPosition } = worldState;
    const time = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.1);

    for (let i = 0; i < count; i++) {
      let age = data.age[i] + dt;
      if (age >= life && Math.random() < dt * 20) {
        // Se muestrea un punto cercano y solo nace una salpicadura dentro de una zona activa.
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.sqrt(Math.random()) * radius;
        const x = shipPosition.x + Math.cos(angle) * distance;
        const z = shipPosition.z + Math.sin(angle) * distance;
        if (Math.random() < getStormIntensityAt(cells, x, z)) {
          data.x[i] = x;
          data.z[i] = z;
          age = 0;
        }
      }
      data.age[i] = age;

      if (age >= life) {
        dummy.scale.setScalar(0); // Inactiva: no se ve
        tint.setScalar(0);
      } else {
        const progress = age / life;
        const x = data.x[i];
        const z = data.z[i];
        const dx = x - VORTEX_CONFIG.entryXZ[0];
        const dz = z - VORTEX_CONFIG.entryXZ[1];
        const radiusFromVortex = Math.hypot(dx, dz);
        const mouthRadius =
          VORTEX_CONFIG.vortexMouthLocalRadius *
          VORTEX_CONFIG.vortexScale;
        let y;
        if (radiusFromVortex <= mouthRadius) {
          const wall = sampleVortexWall(radiusFromVortex);
          y = wall.y + 0.2;
          if (radiusFromVortex > 0) {
            wallNormal
              .set(
                (-wall.slope * dx) / radiusFromVortex,
                1,
                (-wall.slope * dz) / radiusFromVortex,
              )
              .normalize();
          } else {
            wallNormal.copy(up);
          }
        } else {
          y =
            BULLET.seaLevel +
            sampleWave(x, z, time, wave.current).height +
            0.2;
          wallNormal.copy(up);
        }
        dummy.position.set(data.x[i], y, data.z[i]);
        dummy.quaternion.setFromUnitVectors(RING_NORMAL, wallNormal);
        dummy.scale.setScalar(THREE.MathUtils.lerp(0.4, maxScale, progress)); // El anillo se expande
        tint.setScalar((1 - progress) ** 1.5 * 0.7); // Con mezcla aditiva, menos brillo = más transparente
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  // oxlint-enable react/immutability

  return (
    <instancedMesh
      ref={meshRef}
      args={[null, null, count]}
      frustumCulled={false}
      renderOrder={1}
      visible={false}
    >
      <ringGeometry args={[0.55, 1, 20]} />
      <meshBasicMaterial
        color={color}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  );
}