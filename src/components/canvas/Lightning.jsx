import { BULLET } from "@/config/bullets";
import { WEATHER } from "@/config/weather";
import { VORTEX_CONFIG } from "@/config/vortex";
import {
  stormCloudFragmentShader,
  stormCloudVertexShader,
} from "@/shaders/vortexShaders";
import { useWorldStore } from "@/store/useWorldStore";
import { getStormIntensityAt } from "@/utils/storm";
import { sampleWave } from "@/utils/waves";
import { worldState } from "@/utils/worldState";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const POINTS = 14;
const SEGMENTS = POINTS - 1;
const OFFSETS = [[0, 0], [0.9, 0], [0, 0.9]];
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

function writeBolt(positions, x, z, topY, bottomY, jitter) {
  for (let i = 0; i < POINTS; i++) {
    const progress = i / SEGMENTS;
    const sway = Math.sin(progress * Math.PI) * jitter;
    baseX[i] = x + (Math.random() - 0.5) * 2 * sway;
    baseZ[i] = z + (Math.random() - 0.5) * 2 * sway;
    baseY[i] = THREE.MathUtils.lerp(topY, bottomY, progress);
  }

  let vertex = 0;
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
  } = WEATHER.lightning;
  const markRef = useRef();
  const strike = useRef({
    active: false,
    storming: false,
    start: 0,
    x: 0,
    z: 0,
    next: firstDelay,
  });
  const forward = useMemo(() => new THREE.Vector3(), []);
  const wave = useRef({ height: 0, slopeX: 0, slopeZ: 0 });
  const cloud = useMemo(() => {
    const geometry = new THREE.RingGeometry(
      VORTEX_CONFIG.cloudInnerRadius,
      VORTEX_CONFIG.cloudOuterRadius,
      64,
    );
    const uniforms = {
      uTime: { value: 0 },
      uLightningPos: { value: new THREE.Vector3() },
      uLightningIntensity: { value: 0 },
      uStormIntensity: { value: 0 },
      uCloudInnerRadius: { value: VORTEX_CONFIG.cloudInnerRadius },
      uCloudOuterRadius: { value: VORTEX_CONFIG.cloudOuterRadius },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: stormCloudVertexShader,
      fragmentShader: stormCloudFragmentShader,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { geometry, material, uniforms };
  }, []);

  const { bolt, geometry, material } = useMemo(() => {
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array(OFFSETS.length * SEGMENTS * 2 * 3),
        3,
      ),
    );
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
      cloud.geometry.dispose();
      cloud.material.dispose();
    },
    [geometry, material, cloud],
  );

  // oxlint-disable react/immutability -- El rayo, el anillo y el estado visual se actualizan por frame.
  useFrame(({ camera, clock }) => {
    const mark = markRef.current;
    if (!mark) return;

    const state = strike.current;
    const now = clock.elapsedTime;
    cloud.uniforms.uTime.value = now;
    cloud.uniforms.uLightningPos.value.copy(worldState.lightningPosition);
    cloud.uniforms.uLightningIntensity.value = worldState.lightningIntensity;
    const { weatherEnabled } = useWorldStore.getState();
    cloud.uniforms.uStormIntensity.value =
      weatherEnabled ? (worldState.cells[0]?.active ?? 0) : 0;
    const storming = weatherEnabled && worldState.storm >= minStorm;

    if (!storming) {
      state.active = false;
      state.storming = false;
      state.next = now + firstDelay;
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
    }

    if (!state.active && now >= state.next) {
      const { shipPosition, cells } = worldState;
      const safeMinInterval = Math.max(minInterval, 1);
      const safeMaxInterval = Math.max(maxInterval, safeMinInterval);
      state.next =
        now +
        safeMinInterval +
        Math.random() * (safeMaxInterval - safeMinInterval);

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
        if (getStormIntensityAt(cells, x, z) < minStorm) continue;
        state.x = x;
        state.z = z;
        foundStrikePoint = true;
        break;
      }
      if (!foundStrikePoint) return;

      state.start = now;
      state.active = true;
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
        geometry={cloud.geometry}
        material={cloud.material}
        position={[
          VORTEX_CONFIG.entryXZ[0],
          VORTEX_CONFIG.cloudY,
          VORTEX_CONFIG.entryXZ[1],
        ]}
        rotation-x={-Math.PI / 2}
        frustumCulled={false}
        renderOrder={1}
      />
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
