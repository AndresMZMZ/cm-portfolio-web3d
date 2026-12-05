import { BULLET } from "@/config/bullets";
import { useBulletStore } from "@/store/useBulletStore";
import { playAudioEffect } from "@/utils/audio";
import { useFrame } from "@react-three/fiber";
import { useBeforePhysicsStep } from "@react-three/rapier";
import { useRef } from "react";

const isFiniteVector3 = (value) =>
  (Array.isArray(value) || ArrayBuffer.isView(value)) &&
  value.length === 3 &&
  Array.from(value).every(Number.isFinite);

export default function SalvoController() {
  const pendingShots = useRef([]);

  useFrame((state) => {
    const { takeDueShots } = useBulletStore.getState();
    const dueShots = takeDueShots(performance.now() / 1000);
    pendingShots.current.push(
      ...dueShots.map((shot) => ({
        ...shot,
        velocity: isFiniteVector3(shot.direction)
          ? shot.direction.map((component) => component * BULLET.speed)
          : null,
        launchTime: state.clock.elapsedTime,
      })),
    );
  });

  useBeforePhysicsStep(() => {
    const shots = pendingShots.current.splice(0);
    if (shots.length === 0) return;

    const { fireBullet, addCannonSmoke } = useBulletStore.getState();
    for (const shot of shots) {
      if (
        !isFiniteVector3(shot.position) ||
        !isFiniteVector3(shot.velocity) ||
        !Number.isFinite(shot.launchTime) ||
        (shot.muzzlePosition && !isFiniteVector3(shot.muzzlePosition))
      ) {
        console.error("Skipping cannon shot with non-finite launch data", {
          shotId: shot.shotId,
          source: shot.source,
        });
        continue;
      }

      playAudioEffect("cannon");
      if (shot.muzzlePosition) addCannonSmoke(shot.muzzlePosition);
      fireBullet(
        shot.position,
        shot.velocity,
        shot.salvoId,
        shot.shotId,
        shot.launchTime,
        shot.source ?? "player",
      );
    }
  });

  return null;
}
