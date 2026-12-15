import { useGameStore } from "@/store/useGameStore";
import { VORTEX_CONFIG } from "@/config/vortex";

export default function TeleportFade() {
  const isTeleportFading = useGameStore((state) => state.isTeleportFading);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "#000",
        opacity: isTeleportFading ? 1 : 0,
        pointerEvents: isTeleportFading ? "auto" : "none",
        transition: `opacity ${VORTEX_CONFIG.fadeOutDuration * 1000}ms ease-in-out`,
      }}
    />
  );
}
