import { IMPACTS } from "@/config/impacts";
import { WEATHER } from "@/config/weather";
import { useBulletStore } from "@/store/useBulletStore";
import { playAudioEffect } from "@/utils/audio";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const DISC_GEOMETRY = new THREE.CircleGeometry(1, 20);
const SHARD_GEOMETRY = new THREE.TetrahedronGeometry(1, 0);
const SMOKE_GEOMETRY = new THREE.SphereGeometry(1, 8, 6);
const FLAME_GEOMETRY = new THREE.ConeGeometry(0.42, 1, 6, 1);
const EMBER_GEOMETRY = new THREE.SphereGeometry(0.12, 6, 4);
const LOCAL_NORMAL = new THREE.Vector3(0, 0, 1);
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const WIND_X = WEATHER.wind.direction[0];
const WIND_Z = WEATHER.wind.direction[1];
const scorchOpacity = new THREE.InstancedBufferAttribute(
  new Float32Array(IMPACTS.maxScorchMarks),
  1,
);
const shardOpacity = new THREE.InstancedBufferAttribute(
  new Float32Array(IMPACTS.maxScorchMarks * 3),
  1,
);
DISC_GEOMETRY.setAttribute("aMarkOpacity", scorchOpacity);
SHARD_GEOMETRY.setAttribute("aMarkOpacity", shardOpacity);

function addOpacityShader(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aMarkOpacity;\nvarying float vMarkOpacity;\nvarying vec2 vMarkUv;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvMarkOpacity = aMarkOpacity;\nvMarkUv = uv;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vMarkOpacity;\nvarying vec2 vMarkUv;",
      )
      .replace(
        "#include <opaque_fragment>",
        "float markRadius = length(vMarkUv - vec2(0.5)) * 2.0;\n" +
          "float markEdge = 1.0 - smoothstep(0.58, 0.98, markRadius);\n" +
          "diffuseColor.a *= vMarkOpacity * markEdge;\n#include <opaque_fragment>",
      );
  };
  material.customProgramCacheKey = () => "impact-mark-opacity-v1";
  return material;
}

function createMarkMaterial(options) {
  return addOpacityShader(
    new THREE.MeshBasicMaterial({
      ...options,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    }),
  );
}

function randomValue(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function ScorchMarks({ marks }) {
  const scorchRef = useRef();
  const shardsRef = useRef();
  const scratch = useMemo(
    () => ({
      position: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      bitangent: new THREE.Vector3(),
      up: new THREE.Vector3(),
      rotation: new THREE.Quaternion(),
      twist: new THREE.Quaternion(),
      scale: new THREE.Vector3(),
      matrix: new THREE.Matrix4(),
      color: new THREE.Color(),
    }),
    [],
  );
  const { scorchMaterial, shardMaterial } = useMemo(
    () => ({
      scorchMaterial: createMarkMaterial({
        color: "#ffffff",
        opacity: 0.84,
      }),
      shardMaterial: createMarkMaterial({
        color: "#ffffff",
      }),
    }),
    [],
  );

  useLayoutEffect(() => {
    const scorchMesh = scorchRef.current;
    const shardMesh = shardsRef.current;
    if (!scorchMesh || !shardMesh) return;

    const {
      position,
      normal,
      tangent,
      bitangent,
      up,
      rotation,
      twist,
      scale,
      matrix,
      color,
    } = scratch;
    scorchMesh.count = marks.length;
    shardMesh.count = marks.length * 3;

    marks.forEach((mark, index) => {
      normal.fromArray(mark.normal).normalize();
      position.fromArray(mark.position).addScaledVector(normal, 0.24);
      rotation.setFromUnitVectors(LOCAL_NORMAL, normal);
      twist.setFromAxisAngle(normal, randomValue(mark.id) * Math.PI * 2);
      rotation.multiply(twist);
      const size = IMPACTS.scorchSize * (0.78 + randomValue(mark.id + 1) * 0.6);
      scale.set(size, size * (0.72 + randomValue(mark.id + 2) * 0.45), 1);
      matrix.compose(position, rotation, scale);
      scorchMesh.setMatrixAt(index, matrix);
      color.setHSL(0.58, 0.035, 0.19 + randomValue(mark.id + 3) * 0.08);
      scorchMesh.setColorAt(index, color);

      up.set(
        Math.abs(normal.y) > 0.9 ? 1 : 0,
        Math.abs(normal.y) > 0.9 ? 0 : 1,
        0,
      );
      tangent.crossVectors(normal, up).normalize();
      bitangent.crossVectors(normal, tangent).normalize();
      for (let shardIndex = 0; shardIndex < 3; shardIndex++) {
        const seed = mark.id * 7 + shardIndex;
        const spread = size * (0.17 + randomValue(seed + 4) * 0.28);
        position
          .fromArray(mark.position)
          .addScaledVector(tangent, (randomValue(seed + 5) - 0.5) * spread * 2)
          .addScaledVector(
            bitangent,
            (randomValue(seed + 6) - 0.5) * spread * 2,
          )
          .addScaledVector(normal, 0.28);
        rotation.setFromUnitVectors(LOCAL_NORMAL, normal);
        twist.setFromAxisAngle(normal, randomValue(seed + 7) * Math.PI * 2);
        rotation.multiply(twist);
        const shardSize = 0.22 + randomValue(seed + 8) * 0.24;
        scale.set(shardSize, shardSize * 0.7, shardSize);
        matrix.compose(position, rotation, scale);
        const shardIndexInMesh = index * 3 + shardIndex;
        shardMesh.setMatrixAt(shardIndexInMesh, matrix);
        color.setHSL(0.58, 0.025, 0.32 + randomValue(seed + 9) * 0.12);
        shardMesh.setColorAt(shardIndexInMesh, color);
      }
    });

    scorchMesh.instanceMatrix.needsUpdate = true;
    shardMesh.instanceMatrix.needsUpdate = true;
    if (scorchMesh.instanceColor) scorchMesh.instanceColor.needsUpdate = true;
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
  }, [marks, scratch]);

  useEffect(
    () => () => {
      scorchMaterial.dispose();
      shardMaterial.dispose();
    },
    [scorchMaterial, shardMaterial],
  );

  const nextPrune = useRef(0);
  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    const scorchValues = scorchOpacity.array;
    const shardValues = shardOpacity.array;
    marks.forEach((mark, index) => {
      const opacity = THREE.MathUtils.clamp(
        1 - (now - mark.createdAt) / IMPACTS.scorchMarkDuration,
        0,
        1,
      );
      scorchValues[index] = opacity;
      shardValues[index * 3] = opacity;
      shardValues[index * 3 + 1] = opacity;
      shardValues[index * 3 + 2] = opacity;
    });
    scorchOpacity.needsUpdate = true;
    shardOpacity.needsUpdate = true;

    if (now >= nextPrune.current) {
      nextPrune.current = now + 0.5;
      useBulletStore.getState().pruneScorchMarks(now);
    }
  });

  return (
    <>
      <instancedMesh
        ref={scorchRef}
        args={[DISC_GEOMETRY, scorchMaterial, IMPACTS.maxScorchMarks]}
        frustumCulled={false}
        renderOrder={2}
        visible={marks.length > 0}
      />
      <instancedMesh
        ref={shardsRef}
        args={[SHARD_GEOMETRY, shardMaterial, IMPACTS.maxScorchMarks * 3]}
        frustumCulled={false}
        renderOrder={2}
        visible={marks.length > 0}
      />
    </>
  );
}

function IslandImpact({ impact }) {
  const age = useRef(0);
  const smokeMeshes = useRef([]);
  const smokeMaterials = useRef([]);
  const flameMeshes = useRef([]);
  const flameMaterials = useRef([]);
  const emberMeshes = useRef([]);
  const emberMaterials = useRef([]);
  const removeIslandEffect = useBulletStore(
    (state) => state.removeIslandEffect,
  );
  useEffect(() => {
    playAudioEffect("islandHit");
  }, [impact.id]);

  const normal = useMemo(
    () => new THREE.Vector3(...impact.normal).normalize(),
    [impact.normal],
  );
  const flameRotation = useMemo(() => {
    const direction = normal
      .clone()
      .multiplyScalar(0.35)
      .addScaledVector(WORLD_UP, 0.95);
    direction.x += WIND_X * 0.18;
    direction.z += WIND_Z * 0.18;
    direction.normalize();
    return new THREE.Quaternion().setFromUnitVectors(WORLD_UP, direction);
  }, [normal]);
  const smokeOffsets = useMemo(
    () =>
      Array.from({ length: IMPACTS.smokePuffsPerImpact }, (_, index) => [
        (randomValue(impact.id + index * 3) - 0.5) * 1.6,
        0,
        (randomValue(impact.id + index * 3 + 1) - 0.5) * 1.6,
      ]),
    [impact.id],
  );
  const emberOffsets = useMemo(
    () =>
      Array.from({ length: 6 }, (_, index) => [
        (randomValue(impact.id + index * 5 + 2) - 0.5) * 2.2,
        randomValue(impact.id + index * 5 + 4) * 1.4,
        (randomValue(impact.id + index * 5 + 3) - 0.5) * 2.2,
      ]),
    [impact.id],
  );

  useFrame((_, delta) => {
    age.current += delta;
    const elapsed = age.current;
    const [x, y, z] = impact.position;
    const [nx, ny, nz] = impact.normal;
    if (elapsed >= IMPACTS.islandEffectDuration) {
      removeIslandEffect(impact.id);
      return;
    }

    // 1. Llamas naranja intenso en la superficie que pierden altura y fuerza poco a poco
    flameMeshes.current.forEach((mesh, index) => {
      const material = flameMaterials.current[index];
      if (!mesh || !material) return;
      const progress = elapsed / IMPACTS.flameDuration;
      mesh.visible = progress < 1;
      if (!mesh.visible) return;

      const decay = Math.pow(1 - progress, 0.85);
      const flicker = 0.8 + 0.2 * Math.sin(elapsed * 22 + index * 2.1);
      const spreadX = (index - 1) * 0.55;
      mesh.position.set(
        x + nx * 0.65 + spreadX + WIND_X * elapsed * 0.65,
        y + ny * 0.65 + 1.8 * decay,
        z + nz * 0.65 + WIND_Z * elapsed * 0.65,
      );
      mesh.quaternion.copy(flameRotation);
      mesh.scale.set(
        1.35 * (0.45 + decay * 0.75), //ancho de la llama
        5.0 * (0.35 + decay * 0.85) * flicker, // altura de la llama 3.4
        2.35 * (0.45 + decay * 0.75), // profundidad de la llama
      );
      material.opacity = 0.96 * decay * flicker;
    });

    // 2. Partículas y brasas incandescentes visibles al acercarse con la mira
    emberMeshes.current.forEach((mesh, index) => {
      const material = emberMaterials.current[index];
      if (!mesh || !material) return;
      const emberCycle = (elapsed + index * 0.35) % 1.8;
      const globalFade = THREE.MathUtils.clamp(
        1 - elapsed / IMPACTS.flameDuration,
        0,
        1,
      );
      const progress = emberCycle / 1.8;
      mesh.visible = globalFade > 0.05;
      if (!mesh.visible) return;

      const offset = emberOffsets[index];
      mesh.position.set(
        x + nx * 0.7 + offset[0] + WIND_X * emberCycle * 1.9,
        y + ny * 0.7 + offset[1] + progress * 8.5,
        z + nz * 0.7 + offset[2] + WIND_Z * emberCycle * 1.9,
      );
      mesh.scale.setScalar((0.95 - progress * 0.55) * (0.5 + globalFade * 0.5));
      material.opacity = (1 - progress) * globalFade;
    });

    // 3. Columna de humo alta hacia el cielo inclinada por el viento global y con disipación suave
    smokeMeshes.current.forEach((mesh, index) => {
      const material = smokeMaterials.current[index];
      if (!mesh || !material) return;
      const spawnDelay = index * 0.22;
      const puffElapsed = elapsed - spawnDelay;
      const progress = puffElapsed / IMPACTS.smokeDuration;
      mesh.visible = puffElapsed >= 0 && progress < 1;
      if (!mesh.visible) return;

      const offset = smokeOffsets[index];
      const fadeIn = Math.min(1, puffElapsed / 0.25);
      const windDrift = Math.pow(puffElapsed, 1.25) * 1.65;
      const climbHeight = puffElapsed * 20.0; // velocidad de subida de la llama
      mesh.position.set(
        x + nx * 0.45 + offset[0] + WIND_X * windDrift,
        y + ny * 0.65 + climbHeight,
        z + nz * 0.45 + offset[2] + WIND_Z * windDrift,
      );
      mesh.scale.setScalar(1.4 + progress * 4.8);
      material.opacity =
        IMPACTS.smokeOpacity * fadeIn * Math.pow(1 - progress, 1.5);
    });
  });

  return (
    <>
      {smokeOffsets.map((_, index) => (
        <mesh
          key={`smoke-${impact.id}-${index}`}
          ref={(mesh) => {
            smokeMeshes.current[index] = mesh;
          }}
          geometry={SMOKE_GEOMETRY}
          frustumCulled={false}
          renderOrder={3}
          visible={false}
        >
          <meshBasicMaterial
            ref={(material) => {
              smokeMaterials.current[index] = material;
            }}
            color="#5b5753"
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      {[0, 1, 2].map((index) => (
        <mesh
          key={`flame-${impact.id}-${index}`}
          ref={(mesh) => {
            flameMeshes.current[index] = mesh;
          }}
          geometry={FLAME_GEOMETRY}
          frustumCulled={false}
          renderOrder={4}
          visible={false}
        >
          <meshBasicMaterial
            ref={(material) => {
              flameMaterials.current[index] = material;
            }}
            color={index === 1 ? "#ffb326" : "#ff4500"}
            transparent
            opacity={0.95}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      {emberOffsets.map((_, index) => (
        <mesh
          key={`ember-${impact.id}-${index}`}
          ref={(mesh) => {
            emberMeshes.current[index] = mesh;
          }}
          geometry={EMBER_GEOMETRY}
          frustumCulled={false}
          renderOrder={4}
          visible={false}
        >
          <meshBasicMaterial
            ref={(material) => {
              emberMaterials.current[index] = material;
            }}
            color="#ff6a00"
            transparent
            opacity={1}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

export default function IslandImpactEffects() {
  const scorchMarks = useBulletStore((state) => state.scorchMarks);
  const islandEffects = useBulletStore((state) => state.islandEffects);

  return (
    <>
      <ScorchMarks marks={scorchMarks} />
      {islandEffects.map((impact) => (
        <IslandImpact key={impact.id} impact={impact} />
      ))}
    </>
  );
}
