import { SHIP } from "@/config/ship";
import { VORTEX_CONFIG } from "@/config/vortex";
import * as THREE from "three";

function sampleWallRadius(depth) {
  const profile = VORTEX_CONFIG.vortexWallProfile;
  for (let index = 1; index < profile.length; index++) {
    const [lowerDepth, lowerRadius] = profile[index - 1];
    const [upperDepth, upperRadius] = profile[index];
    if (depth <= upperDepth) {
      const progress = THREE.MathUtils.clamp(
        (depth - lowerDepth) / (upperDepth - lowerDepth),
        0,
        1,
      );
      return THREE.MathUtils.lerp(lowerRadius, upperRadius, progress);
    }
  }
  return profile[profile.length - 1][1];
}

function getWallFrame(depth) {
  const sampleStep = 0.025;
  const lowerDepth = Math.max(0, depth - sampleStep);
  const upperDepth = Math.min(1, depth + sampleStep);
  const radialRun =
    Math.abs(sampleWallRadius(upperDepth) - sampleWallRadius(lowerDepth)) *
    VORTEX_CONFIG.vortexScale;
  const verticalRun =
    (upperDepth - lowerDepth) *
    (VORTEX_CONFIG.seaLevel - VORTEX_CONFIG.oceanFloorY);
  const normalLength = Math.hypot(radialRun, verticalRun) || 1;

  return {
    bank: THREE.MathUtils.clamp(
      Math.atan2(verticalRun, radialRun),
      VORTEX_CONFIG.suctionRollMin,
      VORTEX_CONFIG.suctionRollMax,
    ),
    normalRadial: verticalRun / normalLength,
    normalY: -radialRun / normalLength,
  };
}

export function getVortexSuctionPose({ elapsed, startRadius, startAngle, startY }) {
  const progress = THREE.MathUtils.clamp(
    elapsed / VORTEX_CONFIG.suctionDuration,
    0,
    1,
  );
  const eased = progress * progress * (3 - 2 * progress);
  const angle =
    startAngle + VORTEX_CONFIG.suctionRotationSpeed * elapsed;
  const depthRange = VORTEX_CONFIG.seaLevel - VORTEX_CONFIG.oceanFloorY;
  const startDepth = THREE.MathUtils.clamp(
    (VORTEX_CONFIG.seaLevel - startY) / depthRange,
    0,
    1,
  );
  const targetDepth = THREE.MathUtils.clamp(
    (VORTEX_CONFIG.seaLevel - VORTEX_CONFIG.descentY) / depthRange,
    0,
    1,
  );
  const depth = THREE.MathUtils.lerp(startDepth, targetDepth, eased);
  const wallRadius = sampleWallRadius(depth) * VORTEX_CONFIG.vortexScale;
  const hullHalfWidth =
    (SHIP.colliders[0].right - SHIP.colliders[0].left) / 2;
  const wallBlend = THREE.MathUtils.smoothstep(progress, 0, 0.08);
  const wallFrame = getWallFrame(depth);
  const wallContactRadius = Math.max(
    wallRadius -
      hullHalfWidth +
      VORTEX_CONFIG.wallEmbedDepth * wallFrame.normalRadial,
    0,
  );
  const radius = THREE.MathUtils.lerp(
    startRadius,
    wallContactRadius,
    wallBlend,
  );
  const y =
    VORTEX_CONFIG.seaLevel -
    depth * depthRange +
    VORTEX_CONFIG.wallEmbedDepth * wallFrame.normalY * wallBlend;

  return {
    progress,
    position: {
      x: VORTEX_CONFIG.entryXZ[0] + Math.cos(angle) * radius,
      y,
      z: VORTEX_CONFIG.entryXZ[1] + Math.sin(angle) * radius,
    },
    yaw: Math.PI - angle,
    bank: wallFrame.bank * wallBlend,
    pitch: -VORTEX_CONFIG.suctionPitch * wallBlend,
  };
}

export function getVortexExitPosition(queueSlot = 0) {
  const [x, portalZ] = VORTEX_CONFIG.portalXZ;
  return {
    x: x + queueSlot * VORTEX_CONFIG.portalExitSeparation,
    y: VORTEX_CONFIG.exitY,
    z:
      portalZ -
      VORTEX_CONFIG.portalFrameHalfDepthLocal * VORTEX_CONFIG.portalScale -
      SHIP.colliders[0].front -
      VORTEX_CONFIG.portalExitClearance,
  };
}
