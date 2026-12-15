import { BULLET } from "@/config/bullets";
import { WEATHER } from "@/config/weather";
import { VORTEX_CONFIG } from "@/config/vortex";
import { useWorldStore } from "@/store/useWorldStore";
import { playAudioEffect } from "@/utils/audio";
import { getCellIntensity, getStormIntensityAt } from "@/utils/storm";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const POINTS = 14;
const SEGMENTS = POINTS - 1;
const OFFSETS = [[0, 0], [0.9, 0], [0, 0.9]];
const MAX_BURST_STRIKES = 4;
const BOLT_FLOAT_COUNT = OFFSETS.length * SEGMENTS * 2 * 3;
const BOLT_DURATION = 0.4;
const STRIKE_DURATION = 0.8;
const baseX = new Float32Array(POINTS);
const baseY = new Float32Array(POINTS);
const baseZ = new Float32Array(POINTS);

function pulse(time, at, peak, decay) {
  if (time < at) return 0;
  const rise = 0.03;
  const local = time - at;
  return peak * (local < rise ? local / rise : Math.exp(-(local - rise) / decay));
}

function flashAt(time) {
  return Math.max(pulse(time, 0, 1, 0.07), pulse(time, 0.2, 0.6, 0.08));
}

function nextStrikeTime(now, minInterval, maxInterval) {
  const safeMinInterval = Math.max(minInterval, 1);
  const safeMaxInterval = Math.max(maxInterval, safeMinInterval);
  return now + safeMinInterval + Math.random() * (safeMaxInterval - safeMinInterval);
}

function writeBolt(positions, x, z, topY, bottomY, jitter, boltIndex = 0) {
  for (let i = 0; i < POINTS; i++) {
    const progress = i / SEGMENTS;
    const sway = Math.sin(progress * Math.PI) * jitter;
    baseX[i] = x + (Math.random() - 0.5) * 2 * sway;
    baseZ[i] = z + (Math.random() - 0.5) * 2 * sway;
    baseY[i] = THREE.MathUtils.lerp(topY, bottomY, progress);
  }

  let vertex = boltIndex * BOLT_FLOAT_COUNT;
  for (const [offsetX, offsetZ] of OFFSETS) {
    for (let segment = 0; segment < SEGMENTS; segment++) {
      positions[vertex++] = baseX[segment] + offsetX;
      positions[vertex++] = baseY[segment];
      positions[vertex++] = baseZ[segment] + offsetZ;
      positions[vertex++] = baseX[segment + 1] + offsetX;
      positions[vertex++] = baseY[segment + 1];
      positions[vertex++] = baseZ[segment + 1] + offsetZ;
    }
  }
}

export default function Lightning() {
  const {
    minStorm,
    firstDelay,
    minInterval,
    maxInterval,
    range,
    nearShipChance,
    nearShipRadius,
    cloudHeight,
    boltJitter,
    markLife,
    color,
    vortexBurstMinInterval,
    vortexBurstMaxInterval,
    vortexBurstMinStrikes,
    vortexBurstMaxStrikes,
  } = WEATHER.lightning;
  const markRef = useRef();
  const strike = useRef({
    active: false,
    storming: false,
    localStorming: false,
    start: 0,
    x: 0,
    z: 0,
    next: firstDelay,
    nextVortex: firstDelay,
  });
  const forward = useMemo(() => new THREE.Vector3(), []);
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const { bolt, geometry, material } = useMemo(() => {
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array(MAX_BURST_STRIKES * BOLT_FLOAT_COUNT),
        3,
      ),
    );
    lineGeometry.setDrawRange(0, 0);
    const lineMaterial = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    lines.frustumCulled = false;
    lines.renderOrder = 3;
    lines.visible = false;
    return { bolt: lines, geometry: lineGeometry, material: lineMaterial };
  }, [color]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // oxlint-disable react/immutability -- El rayo, el anillo y el estado visual se actualizan por frame.
  useFrame(({ camera, clock }) => {
    const mark = markRef.current;
    if (!mark) return;

    const state = strike.current;
    const now = clock.elapsedTime;
    const { weatherEnabled } = useWorldStore.getState();
    const { shipPosition, cells } = worldState;
    const vortexCell = cells.find((cell) => cell.vortex);
    const vortexIntensity = vortexCell
      ? getCellIntensity(
          vortexCell,
          VORTEX_CONFIG.entryXZ[0],
          VORTEX_CONFIG.entryXZ[1],
        )
      : 0;
    const vortexStorming =
      weatherEnabled &&
      (vortexIntensity >= minStorm ||
        (WEATHER.forceIntensity !== null &&
          (cells[0]?.active ?? 0) >= minStorm));
    const storming =
      weatherEnabled && (worldState.storm >= minStorm || vortexStorming);

    if (!storming) {
      state.active = false;
      state.storming = false;
      state.localStorming = false;
      state.next = now + firstDelay;
      state.nextVortex = now + firstDelay;
      worldState.flash = 0;
      worldState.lightningIntensity = 0;
      bolt.visible = false;
      material.opacity = 0;
      mark.visible = false;
      return;
    }

    if (!state.storming) {
      state.storming = true;
      state.next = now + firstDelay;
      state.nextVortex = now + firstDelay;
    }
    const localStorming = weatherEnabled && worldState.storm >= minStorm;
    if (state.localStorming !== localStorming) {
      state.localStorming = localStorming;
      if (localStorming) state.next = now + firstDelay;
    }

    if (!state.active && vortexStorming && now >= state.nextVortex) {
      state.nextVortex = nextStrikeTime(
        now,
        vortexBurstMinInterval,
        vortexBurstMaxInterval,
      );
      const burstCount =
        vortexBurstMinStrikes +
        Math.floor(
          Math.random() *
            (vortexBurstMaxStrikes - vortexBurstMinStrikes + 1),
        );
      const startAngle = Math.random() * Math.PI * 2;
      const minRadius = VORTEX_CONFIG.cloudInnerRadius + 30;
      const maxRadius = VORTEX_CONFIG.cloudOuterRadius - 30;
      const topY = VORTEX_CONFIG.cloudY;

      state.start = now;
      state.active = true;
      playAudioEffect("thunder");
      state.x = 0;
      state.z = 0;
      for (let boltIndex = 0; boltIndex < burstCount; boltIndex++) {
        const angle =
          startAngle +
          (boltIndex / burstCount) * Math.PI * 2 +
          (Math.random() - 0.5) * 0.35;
        const radius = THREE.MathUtils.lerp(minRadius, maxRadius, Math.random());
        const x = VORTEX_CONFIG.entryXZ[0] + Math.cos(angle) * radius;
        const z = VORTEX_CONFIG.entryXZ[1] + Math.sin(angle) * radius;
        if (boltIndex === 0) {
          state.x = x;
          state.z = z;
          worldState.lightningPosition.set(x, topY, z);
        }
        writeBolt(
          geometry.attributes.position.array,
          x,
          z,
          topY,
          BULLET.seaLevel,
          boltJitter,
          boltIndex,
        );
      }
      geometry.setDrawRange(0, burstCount * OFFSETS.length * SEGMENTS * 2);
      geometry.attributes.position.needsUpdate = true;
    } else if (!state.active && localStorming && now >= state.next) {
      state.next = nextStrikeTime(now, minInterval, maxInterval);
      camera.getWorldDirection(forward);
      const forwardAngle = Math.atan2(forward.z, forward.x);
      let foundStrikePoint = false;
      for (let attempt = 0; attempt < 64; attempt++) {
        const nearShip = Math.random() < nearShipChance;
        const angle = nearShip
          ? Math.random() * Math.PI * 2
          : forwardAngle + (Math.random() - 0.5) * 2.2;
        const distance = nearShip
          ? Math.random() * nearShipRadius
          : THREE.MathUtils.lerp(120, range, Math.random());
        const x = shipPosition.x + Math.cos(angle) * distance;
        const z = shipPosition.z + Math.sin(angle) * distance;
        if (
          vortexCell &&
          getCellIntensity(vortexCell, x, z) >= minStorm
        ) {
          continue;
        }
        if (getStormIntensityAt(cells, x, z) < minStorm) continue;
        state.x = x;
        state.z = z;
        foundStrikePoint = true;
        break;
      }
      if (!foundStrikePoint) return;

      state.start = now;
      state.active = true;
      playAudioEffect("thunder");
      worldState.lightningPosition.set(
        state.x,
        BULLET.seaLevel + cloudHeight,
        state.z,
      );

      writeBolt(
        geometry.attributes.position.array,
        state.x,
        state.z,
        BULLET.seaLevel + cloudHeight,
        BULLET.seaLevel,
        boltJitter,
      );
      geometry.setDrawRange(0, OFFSETS.length * SEGMENTS * 2);
      geometry.attributes.position.needsUpdate = true;
    }

    if (!state.active) {
      worldState.flash = 0;
      worldState.lightningIntensity = 0;
      bolt.visible = false;
      material.opacity = 0;
      mark.visible = false;
      return;
    }

    const elapsed = now - state.start;
    if (elapsed > Math.max(STRIKE_DURATION, markLife)) {
      state.active = false;
      worldState.flash = 0;
      worldState.lightningIntensity = 0;
      bolt.visible = false;
      material.opacity = 0;
      mark.visible = false;
      return;
    }

    const flash = flashAt(elapsed);
    worldState.flash = flash;
    worldState.lightningIntensity = flash;
    bolt.visible = elapsed < BOLT_DURATION;
    material.opacity = flash;

    const progress = elapsed / markLife;
    mark.visible = progress < 1;
    if (mark.visible) {
      const y =
        BULLET.seaLevel +
        sampleWave(state.x, state.z, now, wave.current).height +
        0.25;
      mark.position.set(state.x, y, state.z);
      mark.scale.setScalar(THREE.MathUtils.lerp(4, 16, progress));
      mark.material.opacity = (1 - progress) ** 1.5 * 0.9;
    }
  });
  // oxlint-enable react/immutability

  return (
    <>
      <primitive object={bolt} />
      <mesh
        ref={markRef}
        rotation-x={-Math.PI / 2}
        renderOrder={2}
        visible={false}
      >
        <ringGeometry args={[0.6, 1, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
