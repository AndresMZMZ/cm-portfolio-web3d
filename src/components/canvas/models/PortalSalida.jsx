import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { portalFilmFragmentShader, portalFilmVertexShader } from "@/shaders/vortexShaders";
import { VORTEX_CONFIG } from "@/config/vortex";
import { logDepthFragment, logDepthVertex } from "@/utils/logDepth";
import { worldState } from "@/utils/worldState";
import { useEffect, useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";

const PORTAL_FRAME = { topYLocal: 8.497 + 138 };

export function PortalSalidaColliders({
  position,
  rotation = [0, 0, 0],
}) {
  const { portalScale, portalColliderRingRadius, portalColliderRingThickness } =
    VORTEX_CONFIG;
  const segmentCount = VORTEX_CONFIG.portalColliderSegments;
  const openBottomSegments = VORTEX_CONFIG.portalColliderOpenBottomSegments;
  const segmentAngle = (Math.PI * 2) / segmentCount;
  const bottomSegmentStart =
    Math.floor((segmentCount * 3) / 4) - Math.floor(openBottomSegments / 2);
  const ringCenterY =
    PORTAL_FRAME.topYLocal * portalScale - portalColliderRingRadius;
  const halfSegmentLength =
    portalColliderRingRadius * Math.sin(segmentAngle / 2);
  const halfDepth =
    VORTEX_CONFIG.portalFrameHalfDepthLocal * portalScale;

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={rotation}
    >
      {Array.from({ length: segmentCount }, (_, index) => {
        const bottomIndex =
          (index - bottomSegmentStart + segmentCount) % segmentCount;
        if (bottomIndex < openBottomSegments) return null;

        const angle = index * segmentAngle;
        return (
          <CuboidCollider
            key={index}
            args={[
              portalColliderRingThickness / 2,
              halfSegmentLength,
              halfDepth,
            ]}
            position={[
              portalColliderRingRadius * Math.cos(angle),
              ringCenterY + portalColliderRingRadius * Math.sin(angle),
              0,
            ]}
            rotation={[0, 0, angle]}
          />
        );
      })}
    </RigidBody>
  );
}

export function PortalSalida(props) {
  const { nodes, materials } = useGLTF("/models/portal-salida.glb");
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const filmMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: logDepthVertex(portalFilmVertexShader),
        fragmentShader: logDepthFragment(portalFilmFragmentShader),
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