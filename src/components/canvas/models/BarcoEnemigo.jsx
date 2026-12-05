import { ENEMY_SHIP } from "@/config/enemyShip";
import { Center, useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";

// Variante del barco del jugador (mismo .glb, materiales clonados y recoloreados). No duplica el modelo en memoria.
// Nombres en inglés: damaged (dañado), sail (vela), wood (madera), hull (casco). Puedes renombrarlos a tu gusto.
// Docs: threejs.org/docs, busca "Object3D.clone" y "Material.clone".
function BarcoEnemigo({ damaged = false }) {
  const { scene } = useGLTF("/models/barco-prueba.glb");

  const { model, materials } = useMemo(() => {
    const copy = scene.clone(true);
    const clones = [];
    copy.traverse((object) => {
      if (!object.isMesh) return;
      const material = object.material.clone();
      if (ENEMY_SHIP.sailMaterials.includes(material.name)) {
        material.map = null;
        material.color.set(ENEMY_SHIP.sailColor);
        material.needsUpdate = true;
      } else if (ENEMY_SHIP.woodMaterials.includes(material.name)) {
        material.color.set(ENEMY_SHIP.woodColor);
        material.emissive.set(ENEMY_SHIP.woodColor);
        material.emissiveIntensity = ENEMY_SHIP.woodEmissiveIntensity;
      }
      if (damaged && ENEMY_SHIP.wreckHiddenMaterials.includes(material.name)) {
        object.visible = false;
      }
      object.castShadow = true;
      object.receiveShadow = true;
      object.material = material;
      clones.push(material);
    });
    return { model: copy, materials: clones };
  }, [scene, damaged]);

  // Los materiales clonados son propios de esta instancia; las texturas se comparten y no se liberan aquí.
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);

  return (
    <group scale={10}>
      <primitive object={model} />
    </group>
  );
}

// Casco listo para colgar de un cuerpo físico: misma corrección de giro y altura de flotación que Ship.jsx.
export function EnemyHull({ damaged = false, waterline, tiltRef }) {
  return (
    <group rotation={[0, ENEMY_SHIP.modelYawOffset, 0]} position-y={-waterline}>
      <group ref={tiltRef}>
        <Center top>
          <BarcoEnemigo damaged={damaged} />
        </Center>
      </group>
    </group>
  );
}