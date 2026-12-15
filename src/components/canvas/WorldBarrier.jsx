import { WORLD, WORLD_BARRIER } from "@/config/world";
import {
  worldBarrierFragmentShader,
  worldBarrierVertexShader,
} from "@/shaders/worldBarrierShaders";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { playAudioEffect } from "@/utils/audio";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const CENTER_X = (WORLD.bounds.left + WORLD.bounds.right) / 2;
const CENTER_Y = (WORLD.bounds.bottom + WORLD.bounds.top) / 2;
const CENTER_Z = (WORLD.bounds.back + WORLD.bounds.front) / 2;
const RADIUS = Math.min(
  Math.abs(WORLD.bounds.right - WORLD.bounds.left) / 2,
  Math.abs(WORLD.bounds.front - WORLD.bounds.back) / 2,
);

function getDistanceToBoundary() {
  return (
    RADIUS -
    Math.hypot(
      worldState.shipPosition.x - CENTER_X,
      worldState.shipPosition.z - CENTER_Z,
    )
  );
}

function BarrierVisual() {
  const lastImpactVersion = useRef(worldState.barrierImpact.version);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uFlowSpeed: { value: WORLD_BARRIER.flowSpeed },
      uBaseColor: { value: new THREE.Color(WORLD_BARRIER.baseColor) },
      uVeinColor: { value: new THREE.Color(WORLD_BARRIER.veinColor) },
      uImpactUv: { value: new THREE.Vector2(-1, -1) },
      uImpactTime: { value: -1000 },
      uImpactStrength: { value: 0 },
      uImpactRadius: { value: WORLD_BARRIER.impactRadius },
      uImpactDuration: { value: WORLD_BARRIER.impactDuration },
      uBarrierRadius: { value: RADIUS },
      uBarrierHeight: { value: WORLD_BARRIER.height },
    }),
    [],
  );
  const geometry = useMemo(
    () =>
      new THREE.CylinderGeometry(
        RADIUS,
        RADIUS,
        WORLD_BARRIER.height,
        256,
        1,
        true,
      ),
    [],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: logDepthVertex(worldBarrierVertexShader),
        fragmentShader: logDepthFragment(worldBarrierFragmentShader),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [uniforms],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // oxlint-disable react/immutability -- Shader uniforms are mutable frame state.
  useFrame((state) => {
    const distanceToEdge = getDistanceToBoundary();
    const proximity = 1.0 - THREE.MathUtils.smoothstep(
      distanceToEdge,
      0.0,
      WORLD_BARRIER.activationDistance,
    );
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uOpacity.value = WORLD_BARRIER.opacity * proximity;

    const impact = worldState.barrierImpact;
    if (impact.version !== lastImpactVersion.current) {
      playAudioEffect("barrier");
      const angle = Math.atan2(
        impact.position.x - CENTER_X,
        impact.position.z - CENTER_Z,
      );
      uniforms.uImpactUv.value.set(
        (angle / (Math.PI * 2) + 1) % 1,
        THREE.MathUtils.clamp(
          (impact.position.y - (CENTER_Y - WORLD_BARRIER.height / 2)) /
            WORLD_BARRIER.height,
          0,
          1,
        ),
      );
      uniforms.uImpactTime.value = state.clock.elapsedTime;
      uniforms.uImpactStrength.value = 1;
      lastImpactVersion.current = impact.version;
    }
  });
  // oxlint-enable react/immutability

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[CENTER_X, CENTER_Y, CENTER_Z]}
    />
  );
}

export default function WorldBarrier() {
  const [isNearBoundary, setIsNearBoundary] = useState(false);
  const isMounted = useRef(false);

  // oxlint-disable react/immutability -- State changes only when crossing the activation threshold.
  useFrame(() => {
    const shouldMount =
      getDistanceToBoundary() <= WORLD_BARRIER.activationDistance;
    if (shouldMount !== isMounted.current) {
      isMounted.current = shouldMount;
      setIsNearBoundary(shouldMount);
    }
  });
  // oxlint-enable react/immutability

  return isNearBoundary ? <BarrierVisual /> : null;
}
