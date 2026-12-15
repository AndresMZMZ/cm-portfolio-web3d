import { enemyPose, useEnemyStore } from "@/store/useEnemyStore";
import { worldState } from "@/utils/worldState";

export function getVesselWakeState(source) {
  if (source !== "enemy") {
    return {
      active: true,
      position: worldState.shipPosition,
      heading: worldState.shipHeading,
      speed: worldState.shipSpeed,
      teleportPhase: worldState.teleportPhase,
    };
  }

  return {
    active: useEnemyStore.getState().alive,
    position: enemyPose,
    heading: enemyPose.yaw,
    speed: enemyPose.speed,
    teleportPhase: enemyPose.teleportPhase,
  };
}
