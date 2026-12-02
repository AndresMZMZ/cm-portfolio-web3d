import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { portalFilmFragmentShader, portalFilmVertexShader } from "@/shaders/vortexShaders";
import { worldState } from "@/utils/worldState";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

export function PortalSalida(props) {
  const { nodes, materials } = useGLTF("/models/portal-salida.glb");
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const filmMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: portalFilmVertexShader,
        fragmentShader: portalFilmFragmentShader,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    [uniforms],
  );

  useEffect(() => () => filmMaterial.dispose(), [filmMaterial]);

  // oxlint-disable react/immutability -- Shader time is mutable Three.js frame state.
  useFrame((_, delta) => {
    uniforms.uTime.value += delta * worldState.portalTimeScale;
  });
  // oxlint-enable react/immutability

  return (
    <group {...props} dispose={null}>
      <mesh
        castShadow
        receiveShadow
        geometry={nodes.Portal_Base.geometry}
        material={materials.Roca_Base_Portal}
        position={[0, 2.497, 0]}
      />
      <mesh
        castShadow
        receiveShadow
        geometry={nodes.Portal_Marco.geometry}
        material={materials.material_0}
        position={[0, 8.497, 0]}
      />
      <mesh
        castShadow
        receiveShadow
        geometry={nodes.Portal_Nucleo.geometry}
        material={filmMaterial}
        position={[0, 8.497, 0]}
      />
    </group>
  );
}

useGLTF.preload("/models/portal-salida.glb");