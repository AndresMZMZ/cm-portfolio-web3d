import { BULLET } from "@/config/bullets";
import { useBulletStore } from "@/store/useBulletStore";
import { playAudioEffect } from "@/utils/audio";
import { useFrame } from "@react-three/fiber";

export default function SalvoController() {
  useFrame((state) => {
    const { takeDueShots, fireBullet, addCannonSmoke } = useBulletStore.getState();
    const dueShots = takeDueShots(performance.now() / 1000);
    for (const shot of dueShots) {
      playAudioEffect("cannon");
      if (shot.muzzlePosition) addCannonSmoke(shot.muzzlePosition);
      fireBullet(
        shot.position,
        shot.direction,
        BULLET.speed,
        shot.salvoId,
        shot.shotId,
        state.clock.elapsedTime,
      );
    }
  });

  return null;
}
