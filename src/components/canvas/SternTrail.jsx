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

// Rastro de popa (HU10-3): una cinta que pasa por las últimas posiciones de la popa guardadas en un buffer circular (ring buffer).
// Como las muestras viven en el mundo, la cola dibuja la curva real del recorrido; la textura queda fija en el agua.
// Al detenerse no entran muestras nuevas y las existentes envejecen más rápido hasta disiparse. En reversa el rastro es corto y suave.
// Todo se guarda en arreglos de tamaño fijo creados una vez: no se crean objetos por frame.
// Nombres en inglés: trail (rastro), sample (muestra), head (cabeza: donde se escribe la siguiente muestra), count (cuántas hay),
// age (edad), power (intensidad), path (recorrido acumulado), anchor (ancla: punto de la popa), used (secciones usadas).
const FOAM = new THREE.Color(WAKE.foamColor);
const TINT = new THREE.Color(WAKE.tintColor);
const [STERN_X, STERN_Z] = WAKE.hull.stern;

// Guarda una muestra nueva en la cabeza del buffer y avanza; si está lleno, sobrescribe la más vieja.
function pushSample(sim, x, y, z, power, path, capacity) {
  const i = sim.head;
  sim.x[i] = x;
  sim.y[i] = y;
  sim.z[i] = z;
  sim.age[i] = 0;
  sim.power[i] = power;
  sim.path[i] = path;
  sim.head = (i + 1) % capacity;
  sim.count = Math.min(sim.count + 1, capacity);
  sim.lastX = x;
  sim.lastY = y;
  sim.lastZ = z;
  sim.hasLast = true;
}

export default function SternTrail({ source = "player" }) {
  const {
    lifetime,
    dissipateTime,
    reverseAgeRate,
    reverseFactor,
    spacing,
    resetDistance,
    startInset,
    startWidth,
    endWidth,
    widthPower,
    fadePower,
    fadeStart,
    minSpeedRatio,
    fullSpeedRatio,
    tile,
    opacity,
  } = WAKE.trail;
  // Muestras máximas: las que caben navegando a SHIP.speed durante lifetime, con 25 % de margen.
  const capacity = Math.ceil((lifetime * SHIP.speed * 1.25) / spacing) + 2;
  const groupRef = useRef();
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 }); // Altura de la ola bajo cada sección

  const { ribbon, material, texture, sim } = useMemo(() => {
    // Semilla distinta a la de la ola de proa para que no repitan el mismo patrón de espuma.
    const foamTexture = createFoamTexture({
      ...WAKE.texture,
      seed: WAKE.texture.seed + 1,
      pattern: "stern",
    });
    const foamMaterial = new THREE.MeshBasicMaterial({
      map: foamTexture,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const sections = capacity + 1; // Una por muestra más la sección viva pegada a la popa
    return {
      ribbon: createRibbon(sections),
      material: foamMaterial,
      texture: foamTexture,
      sim: {
        // Buffer circular de muestras
        x: new Float32Array(capacity),
        y: new Float32Array(capacity),
        z: new Float32Array(capacity),
        age: new Float32Array(capacity),
        power: new Float32Array(capacity),
        path: new Float32Array(capacity),
        head: 0,
        count: 0,
        hasLast: false,
        wasSuction: false,
        lastX: 0,
        lastY: 0,
        lastZ: 0,
        traveled: 0, // Odómetro: distancia acumulada entre muestras
        rate: 1, // Rapidez con la que envejecen las muestras (suavizada)
        // Puntos ordenados de la popa hacia atrás, reescritos en cada frame
        pointX: new Float32Array(sections),
        pointY: new Float32Array(sections),
        pointZ: new Float32Array(sections),
        pointAge: new Float32Array(sections),
        pointPower: new Float32Array(sections),
        pointPath: new Float32Array(sections),
      },
    };
  }, [capacity, opacity]);

  useEffect(
    () => () => {
      ribbon.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
    [ribbon, material, texture],
  );

  // oxlint-disable react/immutability -- Los buffers, el material y el estado de la simulación se actualizan en cada frame.
  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const dt = Math.min(delta, 0.1);
    const time = state.clock.elapsedTime;
    const vessel = getVesselWakeState(source);
    const isSuction = vessel.teleportPhase === "suction";
    if (!vessel.active || (vessel.teleportPhase !== "idle" && !isSuction)) {
      sim.count = 0;
      sim.head = 0;
      sim.hasLast = false;
      sim.wasSuction = false;
      sim.traveled = 0;
      group.visible = false;
      return;
    }
    if (isSuction && !sim.wasSuction) {
      sim.count = 0;
      sim.head = 0;
      sim.hasLast = false;
      sim.traveled = 0;
    }
    sim.wasSuction = isSuction;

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

    const speed = Number.isFinite(vessel.speed) ? vessel.speed : 0;
    const speedRatio = speed / SHIP.speed;
    const strength = isSuction
      ? 1
      : THREE.MathUtils.smoothstep(
          Math.abs(speedRatio),
          minSpeedRatio,
          fullSpeedRatio,
        );
    const power = isSuction
      ? 1
      : strength * (speedRatio < 0 ? reverseFactor : 1); // En reversa, al 40 %

    // Ancla: la popa en el mundo, unas unidades dentro del casco para que el inicio de la cinta quede oculto.
    const heading = vessel.heading;
    const forwardX = Math.sin(heading);
    const forwardZ = -Math.cos(heading);
    const rightX = Math.cos(heading);
    const rightZ = Math.sin(heading);
    const localZ = STERN_Z - startInset;
    const anchorX = vessel.position.x + rightX * STERN_X - forwardX * localZ;
    const anchorZ = vessel.position.z + rightZ * STERN_X - forwardZ * localZ;
    const anchorY = isSuction
      ? vessel.position.y + SHIP.waterline + WAKE.yOffset
      : BULLET.seaLevel +
        sampleWave(anchorX, anchorZ, time, wave.current).height +
        WAKE.yOffset;

    // Envejecimiento: navegando a ritmo normal (reversa: más rápido); detenido, la cola se disipa en dissipateTime.
    const movingRate = speedRatio < 0 ? reverseAgeRate : 1;
    const targetRate = THREE.MathUtils.lerp(lifetime / dissipateTime, movingRate, strength);
    sim.rate = THREE.MathUtils.damp(sim.rate, targetRate, 3, dt);
    if (!isSuction) {
      for (let j = 0; j < sim.count; j++) {
        sim.age[(sim.head - 1 - j + capacity) % capacity] += dt * sim.rate;
      }
    }
    // Las muestras más viejas están al final: se descartan las que cumplieron su vida.
    while (sim.count > 0 && sim.age[(sim.head - sim.count + capacity) % capacity] >= lifetime) {
      sim.count--;
    }

    // Emisión: una muestra cada "spacing" unidades recorridas. Un salto grande (teletransporte) reinicia el rastro.
    if ((isSuction || strength > 0.02) && surfaceFade > 0.02) {
      const gap = Math.hypot(
        anchorX - sim.lastX,
        anchorY - sim.lastY,
        anchorZ - sim.lastZ,
      );
      if (!sim.hasLast || gap > resetDistance) {
        sim.count = 0;
        pushSample(sim, anchorX, anchorY, anchorZ, power, sim.traveled, capacity);
      } else if (gap >= spacing) {
        sim.traveled += gap;
        pushSample(sim, anchorX, anchorY, anchorZ, power, sim.traveled, capacity);
      }
    }
    if (
      sim.count === 0 &&
      (strength <= 0.001 || surfaceFade <= 0.001)
    ) {
      group.visible = false;
      return;
    }

    // Puntos de la cinta: la sección viva en la popa y luego las muestras de la más nueva a la más vieja.
    const { pointX, pointZ, pointAge, pointPower, pointPath } = sim;
    const { pointY } = sim;
    const liveGap = sim.hasLast
      ? Math.hypot(
          anchorX - sim.lastX,
          anchorY - sim.lastY,
          anchorZ - sim.lastZ,
        )
      : 0;
    pointX[0] = anchorX;
    pointY[0] = anchorY;
    pointZ[0] = anchorZ;
    pointAge[0] = 0;
    pointPower[0] = power;
    pointPath[0] = sim.traveled + liveGap;
    let used = 1;
    for (let j = 0; j < sim.count; j++) {
      const idx = (sim.head - 1 - j + capacity) % capacity;
      pointX[used] = sim.x[idx];
      pointY[used] = sim.y[idx];
      pointZ[used] = sim.z[idx];
      pointAge[used] = sim.age[idx];
      pointPower[used] = sim.power[idx];
      pointPath[used] = sim.path[idx];
      used++;
    }
    if (used < 2) {
      group.visible = false;
      return;
    }
    group.visible = surfaceFade > 0.001;
    if (!group.visible) return;

    // La dirección de cada sección apunta hacia el barco (de la muestra vieja a la nueva): así el lado de la cinta nunca se invierte.
    let dirX = forwardX;
    let dirZ = forwardZ;
    for (let k = 0; k < used; k++) {
      const newer = k === 0 ? 0 : k - 1;
      const older = k === used - 1 ? k : k + 1;
      const dx = pointX[newer] - pointX[older];
      const dz = pointZ[newer] - pointZ[older];
      const length = Math.hypot(dx, dz);
      if (length > 1e-4) {
        dirX = dx / length;
        dirZ = dz / length;
      }
      const ageFraction = isSuction
        ? 0
        : Math.min(pointAge[k] / lifetime, 1);
      const remainingFoam = 1 - THREE.MathUtils.smoothstep(ageFraction, fadeStart, 1);
      const spreadFraction = THREE.MathUtils.clamp(ageFraction / fadeStart, 0, 1);
      const y = isSuction
        ? pointY[k]
        : BULLET.seaLevel +
          sampleWave(pointX[k], pointZ[k], time, wave.current).height +
          WAKE.yOffset;
      writeSection(
        ribbon,
        k,
        pointX[k],
        y,
        pointZ[k],
        dirX,
        dirZ,
        THREE.MathUtils.lerp(startWidth, endWidth, spreadFraction ** widthPower),
        FOAM.r + (TINT.r - FOAM.r) * ageFraction, // De blanco a turquesa pálido con la edad
        FOAM.g + (TINT.g - FOAM.g) * ageFraction,
        FOAM.b + (TINT.b - FOAM.b) * ageFraction,
        pointPower[k] * remainingFoam ** fadePower * surfaceFade,
        pointPath[k] / tile, // El recorrido acumulado deja la espuma fija en el agua
      );
    }
    finishRibbon(ribbon);
    ribbon.geometry.setDrawRange(0, (used - 1) * 6); // Solo se dibujan las secciones usadas (6 índices por tramo)

    // De noche la espuma se atenúa con la luz del mar (seaLight: 1 de día, 0.12 de noche).
    material.color.setScalar(THREE.MathUtils.lerp(WAKE.nightFloor, 1, worldState.day.seaLight));
  });
  // oxlint-enable react/immutability

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={ribbon.geometry} material={material} frustumCulled={false} renderOrder={1} />
    </group>
  );
}