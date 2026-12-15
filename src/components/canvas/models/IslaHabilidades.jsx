import React, { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { useGLTF, useAnimations } from '@react-three/drei'

export function IslaHabilidades(props) {
  const group = useRef()
  const { scene, animations } = useGLTF('/models/isla-habilidades.glb')
  const { actions } = useAnimations(animations, group)

  useEffect(() => {
    // 1. Activar todas las animaciones (brazo mecánico, puente, tuberías)
    Object.values(actions).forEach((action) => {
      if (action) {
        action.reset().fadeIn(0.2).play()
      }
    })

    // 2. Evitar que desaparezcan partes al girar la cámara y asegurar doble cara
    scene.traverse((obj) => {
      if (obj.isMesh || obj.isSkinnedMesh) {
        obj.frustumCulled = false
        obj.castShadow = true
        obj.receiveShadow = true
        if (obj.material) {
          obj.material.side = THREE.DoubleSide
          obj.material.needsUpdate = true
        }
      }
    })
  }, [actions, scene])

  return (
    <group ref={group} {...props} dispose={null}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload('/models/isla-habilidades.glb')