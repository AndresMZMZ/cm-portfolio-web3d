import { useAnimations, useGLTF } from "@react-three/drei";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export function IslaExperiencia(props) {
  const group = useRef();
  const { nodes, materials, animations } = useGLTF(
    "/models/isla-experiencia.glb",
  );
  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    // 1. Reproducir animaciones
    Object.values(actions).forEach((action) => action?.play());

    // 2. Forzar frustumCulled = false en cada hijo real montado en el ref `group`
    if (group.current) {
      group.current.traverse((obj) => {
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.frustumCulled = false;
        }
      });
    }

    // 3. Corregir materiales de Sketchfab: evitar caras ocultas (DoubleSide)
    // y evitar que la cúpula/transparencias oculten la isla detrás (depthWrite)
    Object.entries(materials).forEach(([name, mat]) => {
      mat.side = THREE.DoubleSide;
      if (name === "sky_sketchfab" || name === "final_alfa") {
        mat.transparent = true;
        mat.depthWrite = false;
      }
      mat.needsUpdate = true;
    });
  }, [actions, materials]);

  const meshTransform = {
    position: [65.142, -3.71, -6.436],
    rotation: [-Math.PI / 2, 0, Math.PI / 2],
    scale: 1.261,
  };

  return (
    <group ref={group} {...props} dispose={null}>
      <group name="Scene" position={[-65.14, 3.71, 6.44]}>
        <group name="Object_15" {...meshTransform}>
          <primitive object={nodes._rootJoint} />
        </group>
        <skinnedMesh
          name="Object_18"
          frustumCulled={false}
          geometry={nodes.Object_18.geometry}
          material={materials.sky_sketchfab}
          skeleton={nodes.Object_18.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_20"
          frustumCulled={false}
          geometry={nodes.Object_20.geometry}
          material={materials.final_gate_low}
          skeleton={nodes.Object_20.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_22"
          frustumCulled={false}
          geometry={nodes.Object_22.geometry}
          material={materials.final_alfa}
          skeleton={nodes.Object_22.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_24"
          frustumCulled={false}
          geometry={nodes.Object_24.geometry}
          material={materials.final_gate_top}
          skeleton={nodes.Object_24.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_26"
          frustumCulled={false}
          geometry={nodes.Object_26.geometry}
          material={materials.final_C}
          skeleton={nodes.Object_26.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_28"
          frustumCulled={false}
          geometry={nodes.Object_28.geometry}
          material={materials.final_B}
          skeleton={nodes.Object_28.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_30"
          frustumCulled={false}
          geometry={nodes.Object_30.geometry}
          material={materials.final_SOMT}
          skeleton={nodes.Object_30.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_32"
          frustumCulled={false}
          geometry={nodes.Object_32.geometry}
          material={materials.final_E}
          skeleton={nodes.Object_32.skeleton}
          {...meshTransform}
        />
        <skinnedMesh
          name="Object_34"
          frustumCulled={false}
          geometry={nodes.Object_34.geometry}
          material={materials.final_A}
          skeleton={nodes.Object_34.skeleton}
          {...meshTransform}
        />
      </group>
    </group>
  );
}

useGLTF.preload("/models/isla-experiencia.glb");
