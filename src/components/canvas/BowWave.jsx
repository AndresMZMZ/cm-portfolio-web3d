import { BULLET } from "@/config/bullets";
import { SHIP } from "@/config/ship";
import { WAKE } from "@/config/wake";
import { createFoamTexture } from "@/utils/foamTexture";
import { createRibbon, finishRibbon, writeSection } from "@/utils/wakeRibbon";
import { sampleWave } from "@/utils/waves";
import { getVesselWakeState } from "@/utils/wakeState";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Ola de proa (HU10-2): dos brazos de espuma en V que salen de la proa y se abren con el ángulo de Kelvin.
// Cada brazo es una cinta (wakeRibbon.js) que se reescribe en cada frame; crece con la velocidad hacia adelante y desaparece al detenerse o ir en reversa.
// La espuma va a y = nivel del mar + altura de la ola + yOffset, con la receta anti parpadeo del proyecto (renderOrder, depthWrite en false, toneMapped en false).
// Nombres en inglés: arm (brazo), side (lado: -1 babor, 1 estribor), strength (fuerza de la ola), origin (origen).
const KELVIN = THREE.MathUtils.degToRad(WAKE.kelvinAngle);
const SIDES = [-1, 1];
const FOAM = new THREE.Color(WAKE.foamColor);
const TINT = new THREE.Color(WAKE.tintColor);
const [BOW_X, BOW_Z] = WAKE.hull.bow;

export default function BowWave({ source = "player" }) {
  const {
    sections,
    armLength,
    startOffset,
    startWidth,
    midWidth,
    widthPeakAt,
    collarLength,
    collarAngle,
    endWidth,
    fadePower,
    fadeStart,
    minSpeedRatio,
    fullSpeedRatio,
    tile,
    flow,
  } = WAKE.bow;
  const groupRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 }); // Altura de la ola bajo cada sección

  const { ribbons, material, texture } = useMemo(() => {
    const foamTexture = createFoamTexture(WAKE.texture);
    const foamMaterial = new THREE.MeshBasicMaterial({
      map: foamTexture,
      vertexColors: true, // Con color de 4 componentes (RGBA) el alpha de cada vértice controla la transparencia
      transparent: true,
      opacity: WAKE.opacity,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    return { ribbons: SIDES.map(() => createRibbon(sections)), material: foamMaterial, texture: foamTexture };
  }, [sections]);

  useEffect(
    () => () => {
      ribbons.forEach((ribbon) => ribbon.geometry.dispose());
      material.dispose();
      texture.dispose();
    },
    [ribbons, material, texture],
  );

  // oxlint-disable react/immutability -- Los buffers, el material y la textura de Three.js se actualizan en cada frame.
  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const vessel = getVesselWakeState(source);
    const isSuction = vessel.teleportPhase === "suction";
    if (!vessel.active || (vessel.teleportPhase !== "idle" && !isSuction)) {
      group.visible = false;
      return;
    }

    const submersionDepth = Math.max(
      BULLET.seaLevel - SHIP.waterline - vessel.position.y,
      0,
    );
    const surfaceFade = isSuction
      ? 1
      : 1 -
        THREE.MathUtils.smoothstep(
          submersionDepth,
          0,
          WAKE.submergeFadeDepth,
        );

    // Solo cuenta la velocidad hacia adelante: en reversa no hay V.
    const shipSpeed = Number.isFinite(vessel.speed)
      ? vessel.speed
      : 0;
    const forwardRatio = Math.max(shipSpeed, 0) / SHIP.speed;
    const strength = isSuction
      ? 1
      : THREE.MathUtils.smoothstep(
          forwardRatio,
          minSpeedRatio,
          fullSpeedRatio,
        ) * surfaceFade;
    group.visible = strength > 0.001;
    if (!group.visible) return;

    const heading = vessel.heading;
    const forwardX = Math.sin(heading); // Vector unitario hacia donde mira el barco
    const forwardZ = -Math.cos(heading);
    const rightX = Math.cos(heading); // Vector unitario hacia estribor
    const rightZ = Math.sin(heading);
    const { x: shipX, z: shipZ } = vessel.position;
    const time = state.clock.elapsedTime;
    const length = THREE.MathUtils.lerp(armLength * 0.35, armLength, strength);

    ribbons.forEach((ribbon, index) => {
      const side = SIDES[index];
      // Origen: en la proa que corta el agua, detrás del bauprés y junto a ambos costados.
      const originX = shipX + rightX * (BOW_X + side * startOffset) - forwardX * BOW_Z;
      const originZ = shipZ + rightZ * (BOW_X + side * startOffset) - forwardZ * BOW_Z;
      let x = originX;
      let z = originZ;
      let previousDistance = 0;
      const angleAt = (distance) =>
        THREE.MathUtils.lerp(
          THREE.MathUtils.degToRad(collarAngle),
          KELVIN,
          THREE.MathUtils.smoothstep(distance, 0, collarLength),
        );

      for (let i = 0; i < sections; i++) {
        const t = i / (sections - 1);
        const distance = t * length;
        if (i > 0) {
          const step = distance - previousDistance;
          const stepAngle = angleAt((distance + previousDistance) / 2);
          const stepX = rightX * side * Math.sin(stepAngle) - forwardX * Math.cos(stepAngle);
          const stepZ = rightZ * side * Math.sin(stepAngle) - forwardZ * Math.cos(stepAngle);
          x += stepX * step;
          z += stepZ * step;
        }
        const angle = angleAt(distance);
        const dirX = rightX * side * Math.sin(angle) - forwardX * Math.cos(angle);
        const dirZ = rightZ * side * Math.sin(angle) - forwardZ * Math.cos(angle);
        const y = isSuction
          ? vessel.position.y + SHIP.waterline + WAKE.yOffset
          : BULLET.seaLevel +
            sampleWave(x, z, time, wave.current).height +
            WAKE.yOffset;
        const remainingFoam = 1 - THREE.MathUtils.smoothstep(t, fadeStart, 1);
        const alpha = strength * remainingFoam ** fadePower;
        const halfWidth =
          t <= widthPeakAt
            ? THREE.MathUtils.lerp(
                startWidth,
                midWidth,
                THREE.MathUtils.smoothstep(t, 0, widthPeakAt),
              )
            : THREE.MathUtils.lerp(
                midWidth,
                endWidth,
                THREE.MathUtils.smoothstep(t, widthPeakAt, 1),
              );
        writeSection(
          ribbon,
          i,
          x,
          y,
          z,
          dirX,
          dirZ,
          halfWidth,
          FOAM.r + (TINT.r - FOAM.r) * t, // De blanco a turquesa pálido
          FOAM.g + (TINT.g - FOAM.g) * t,
          FOAM.b + (TINT.b - FOAM.b) * t,
          alpha,
          distance / tile,
        );
        previousDistance = distance;
      }
      finishRibbon(ribbon);
    });

    // De noche la espuma se atenúa con la luz del mar (seaLight: 1 de día, 0.12 de noche); de día queda al máximo.
    material.color.setScalar(THREE.MathUtils.lerp(WAKE.nightFloor, 1, worldState.day.seaLight));
    texture.offset.x = -time * flow; // La espuma se aleja de la proa
  });
  // oxlint-enable react/immutability

  return (
    <group ref={groupRef} visible={false}>
      {ribbons.map((ribbon, index) => (
        <mesh
          key={SIDES[index]}
          geometry={ribbon.geometry}
          material={material}
          frustumCulled={false}
          renderOrder={1}
        />
      ))}
    </group>
  );
}