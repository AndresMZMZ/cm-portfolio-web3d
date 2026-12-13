import {
  vortexWaterFragmentShader,
  vortexWaterVertexShader,
} from "@/shaders/vortexShaders";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { VORTEX_CONFIG } from "@/config/vortex";
import { worldState } from "@/utils/worldState";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export function Vortice(props) {
  const { nodes } = useGLTF("/models/vortice.glb");
  const groupRef = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOceanTime: { value: 0 },
      uSpeed: { value: VORTEX_CONFIG.vortexWaterSpeed },
      uSurfaceLocalY: { value: VORTEX_CONFIG.vortexSurfaceLocalY },
      uWaveAmplitude: {
        value: 0.25 / VORTEX_CONFIG.vortexVerticalScale,
      },
    }),
    [],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: logDepthVertex(vortexWaterVertexShader),
        fragmentShader: logDepthFragment(vortexWaterFragmentShader),
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: true,
      }),
    [uniforms],
  );

  useEffect(() => () => material.dispose(), [material]);

  // oxlint-disable react/immutability -- Shader uniforms and the Three.js group are mutable frame state.
  useFrame((state, delta) => {
    const timeScale = worldState.vortexTimeScale;
    uniforms.uTime.value += delta * timeScale;
    uniforms.uOceanTime.value = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y -=
        delta * VORTEX_CONFIG.vortexRotationSpeed * timeScale;
    }
  });
  // oxlint-enable react/immutability

  return (
    <group ref={groupRef} {...props} dispose={null}>
      <group scale={[1, -1, 1]}>
        <mesh
          castShadow
          receiveShadow
          geometry={nodes.Vortice_Exterior.geometry}
          material={material}
        />
        <mesh
          castShadow
          receiveShadow
          geometry={nodes.Vortice_Medio.geometry}
          material={material}
        />
        <mesh
          castShadow
          receiveShadow
          geometry={nodes.Vortice_Nucleo.geometry}
          material={material}
        />
        <mesh
          castShadow
          receiveShadow
          geometry={nodes.Vortice_Ondas_Superficie.geometry}
          material={material}
        />
      </group>
    </group>
  );
}

useGLTF.preload("/models/vortice.glb");
