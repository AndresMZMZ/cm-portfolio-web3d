import { VORTEX_CONFIG } from "@/config/vortex";
import {
  stormCloudFragmentShader,
  stormCloudVertexShader,
} from "@/shaders/vortexShaders";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const CLUMPS_PER_LEVEL = 64;
const CLOUD_LEVELS = [
  { y: -22, size: [49, 28, 47] },
  { y: 0, size: [42, 39, 42] },
  { y: 25, size: [35, 48, 34] },
];

function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createCloudField() {
  const count = CLUMPS_PER_LEVEL * CLOUD_LEVELS.length;
  const geometry = new THREE.SphereGeometry(1, 16, 12);
  const uniforms = {
    uTime: { value: 0 },
    uLightningPos: { value: new THREE.Vector3() },
    uLightningIntensity: { value: 0 },
    uCloudCenter: {
      value: new THREE.Vector3(
        VORTEX_CONFIG.entryXZ[0],
        VORTEX_CONFIG.cloudY,
        VORTEX_CONFIG.entryXZ[1],
      ),
    },
    uCloudInnerRadius: { value: VORTEX_CONFIG.cloudInnerRadius },
    uCloudOuterRadius: { value: VORTEX_CONFIG.cloudOuterRadius },
    uCloudFlashIntensity: { value: VORTEX_CONFIG.cloudLightningIntensity },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: logDepthVertex(stormCloudVertexShader),
    fragmentShader: logDepthFragment(stormCloudFragmentShader),
    transparent: false,
    depthTest: true,
    depthWrite: true,
    toneMapped: false,
  });
  const clouds = new THREE.InstancedMesh(geometry, material, count);
  const layers = new Float32Array(count);
  const seeds = new Float32Array(count);
  const random = createRandom(81731);
  const dummy = new THREE.Object3D();
  const footprint = (VORTEX_CONFIG.cloudOuterRadius - VORTEX_CONFIG.cloudInnerRadius) * 0.22;
  const minRadius = VORTEX_CONFIG.cloudInnerRadius + footprint;
  const maxRadius = VORTEX_CONFIG.cloudOuterRadius - footprint;
  let instance = 0;

  CLOUD_LEVELS.forEach((level, levelIndex) => {
    for (let index = 0; index < CLUMPS_PER_LEVEL; index++) {
      const angle =
        (index / CLUMPS_PER_LEVEL) * Math.PI * 2 +
        levelIndex * 0.29 +
        (random() - 0.5) * 0.16;
      const radius = THREE.MathUtils.lerp(minRadius, maxRadius, random());
      const sizeVariation = 0.82 + random() * 0.36;

      dummy.position.set(
        Math.cos(angle) * radius,
        level.y + (random() - 0.5) * 10,
        Math.sin(angle) * radius,
      );
      dummy.rotation.set(
        random() * Math.PI,
        random() * Math.PI * 2,
        random() * Math.PI,
      );
      dummy.scale.set(
        level.size[0] * sizeVariation,
        level.size[1] * (0.82 + random() * 0.36),
        level.size[2] * sizeVariation,
      );
      dummy.updateMatrix();
      clouds.setMatrixAt(instance, dummy.matrix);
      layers[instance] = levelIndex / (CLOUD_LEVELS.length - 1);
      seeds[instance] = random() * 1000;
      instance += 1;
    }
  });

  geometry.setAttribute(
    "aCloudLayer",
    new THREE.InstancedBufferAttribute(layers, 1).setUsage(THREE.StaticDrawUsage),
  );
  geometry.setAttribute(
    "aCloudSeed",
    new THREE.InstancedBufferAttribute(seeds, 1).setUsage(THREE.StaticDrawUsage),
  );
  clouds.instanceMatrix.needsUpdate = true;
  clouds.computeBoundingSphere();

  return { clouds, geometry, material, uniforms };
}

export default function NubesVortice() {
  const groupRef = useRef();
  const field = useMemo(() => createCloudField(), []);

  useEffect(
    () => () => {
      field.geometry.dispose();
      field.material.dispose();
    },
    [field],
  );

  // oxlint-disable react/immutability -- Shader uniforms and group rotation are mutable frame state.
  useFrame((state, delta) => {
    field.uniforms.uTime.value = state.clock.elapsedTime;
    field.uniforms.uLightningPos.value.copy(worldState.lightningPosition);
    field.uniforms.uLightningIntensity.value = worldState.lightningIntensity;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * VORTEX_CONFIG.cloudRotationSpeed;
    }
  });
  // oxlint-enable react/immutability

  return (
    <group
      ref={groupRef}
      position={[
        VORTEX_CONFIG.entryXZ[0],
        VORTEX_CONFIG.cloudY,
        VORTEX_CONFIG.entryXZ[1],
      ]}
      scale={VORTEX_CONFIG.cloudScale}
    >
      <primitive object={field.clouds} dispose={null} />
    </group>
  );
}
