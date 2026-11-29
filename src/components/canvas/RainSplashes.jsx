import { BULLET } from "@/config/bullets";
import { WEATHER } from "@/config/weather";
import { getStormIntensityAt } from "@/utils/storm";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Salpicaduras de la lluvia (HU20): anillos que se expanden y se desvanecen sobre el agua cerca del barco.
// Se reutiliza un grupo fijo de anillos (pool): cuando uno termina, vuelve a nacer en otro punto si hay tormenta.
// Nombres en inglés: splashes (salpicaduras), age (edad), life (vida), progress (avance de la vida), tint (tono).
export default function RainSplashes() {
  const { count, radius, life, maxScale, color } = WEATHER.splashes;
  const meshRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 }); // Altura de la ola bajo cada anillo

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
        const y =
          BULLET.seaLevel +
          sampleWave(data.x[i], data.z[i], time, wave.current).height +
          0.2;
        dummy.position.set(data.x[i], y, data.z[i]);
        dummy.scale.setScalar(THREE.MathUtils.lerp(0.4, maxScale, progress)); // El anillo se expande
        tint.setScalar((1 - progress) ** 1.5 * 0.7); // Con mezcla aditiva, menos brillo = más transparente
      }
      dummy.rotation.set(-Math.PI / 2, 0, 0); // Acostado sobre el agua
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